import { expect, test } from "@playwright/test";

test.describe("Eastory Phase 1 E2E", () => {
  test("Landing -> Register -> Onboarding -> Dashboard -> Journey -> Lesson -> Flashcards -> RBAC", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 1. Landing Page
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Học tiếng Trung & tiếng Nhật/i })
    ).toBeVisible();

    // 2. Register new learner
    const uniqueEmail = `e2e-${Date.now()}@eastory.vn`;
    await page.goto("/register");
    await page.getByLabel("Tên hiển thị").fill("Học Viên E2E");
    await page.getByLabel("Email").fill(uniqueEmail);
    await page.getByLabel("Mật khẩu").fill("Eastory123!");
    await page.getByRole("button", { name: /Đăng ký & Tiếp tục/i }).click();

    // 3. Onboarding Flow
    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByRole("button", { name: /Tiếp tục/i }).click();
    await page.getByRole("button", { name: /Tiếp tục/i }).click();
    await page.getByRole("button", { name: /Hoàn tất & Vào học/i }).click();

    // 4. Dashboard
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /Học Viên E2E/i })
    ).toBeVisible();

    // 5. Learning Journey -> Open first lesson
    await page.goto("/journey");
    await expect(page.getByText("Chào hỏi cơ bản trong ngày")).toBeVisible();
    await page.getByRole("link", { name: "Bắt đầu" }).first().click();

    // 6. Lesson Engine flow
    await expect(page).toHaveURL(/\/lessons\/lesson-ja-1/);
    await page.getByRole("button", { name: /Bắt đầu luyện tập/i }).click();

    // Q1: MCQ
    await page.getByRole("button", { name: /おはようございます/i }).click();
    await page.getByRole("button", { name: /Kiểm tra đáp án/i }).click();
    await page.getByRole("button", { name: /Câu tiếp theo/i }).click();

    // Q2: Listen Choose (intentionally pick wrong to trigger auto-flashcard)
    await page.getByRole("button", { name: /Xin lỗi/i }).click();
    await page.getByRole("button", { name: /Kiểm tra đáp án/i }).click();
    await page.getByRole("button", { name: /Câu tiếp theo/i }).click();

    // Q3: Match Pairs
    await page.getByRole("button", { name: "こんにちは" }).click();
    await page.getByRole("button", { name: "Xin chào" }).click();
    await page.getByRole("button", { name: "水" }).click();
    await page.getByRole("button", { name: "Nước" }).click();
    await page.getByRole("button", { name: "私" }).click();
    await page.getByRole("button", { name: "Tôi" }).click();
    await page.getByRole("button", { name: /Kiểm tra đáp án/i }).click();
    await page.getByRole("button", { name: /Câu tiếp theo/i }).click();

    // Q4: True/False
    await page.getByRole("button", { name: "Đúng" }).click();
    await page.getByRole("button", { name: /Kiểm tra đáp án/i }).click();
    await page.getByRole("button", { name: /Hoàn thành bài học/i }).click();

    // Summary screen
    await expect(page.getByText(/Hoàn thành bài học!/i)).toBeVisible();
    await expect(page.getByText("75%")).toBeVisible();

    // 7. Flashcards FSRS should have the mistaken word
    await page.goto("/flashcards");
    await expect(page.getByText("ありがとうございます")).toBeVisible();
    await page.getByRole("button", { name: /Lật thẻ/i }).click();
    await page.getByRole("button", { name: /Good/i }).click();

    // 8. Vocabulary page & Mobile responsive check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/vocabulary");
    await expect(
      page.getByRole("heading", { name: /Kho từ vựng & Ngữ âm/i })
    ).toBeVisible();

    // 9. RBAC Check: learner cannot access /admin
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/admin");
    await expect(page.getByText(/Không có quyền truy cập/i)).toBeVisible();

    // 10. Admin Login & Console verification
    await page.goto("/login");
    await page.getByRole("button", { name: /Điền Admin Demo/i }).click();
    await page
      .getByRole("main")
      .getByRole("button", { name: "Đăng nhập", exact: true })
      .click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: /Quản trị nội dung & Hệ thống/i })
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
