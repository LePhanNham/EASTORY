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

    // 4. Dashboard (Three.js Sphere + Real Telemetry + Theme Switcher + Hanko Seals)
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /Học Viên E2E/i })
    ).toBeVisible();
    await expect(page.getByText(/Vòng tròn Kiến thức/i)).toBeVisible();
    await expect(page.getByText(/Cân bằng 5 kỹ năng/i)).toBeVisible();
    await expect(page.getByText(/Phủ sóng Chủ đề & FSRS/i)).toBeVisible();
    await expect(page.getByText(/Ấn triện Hanko/i)).toBeVisible();
    await expect(page.getByText("PostgreSQL 16 (Live DB)")).toBeVisible();
    // Switch theme live and restore
    await page.getByRole("button", { name: "Đêm Sumi", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-palette", "sumi");
    await page.getByRole("button", { name: "Studio Sáng", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-palette", "studio");

    // 5. Learning Journey -> Story Episode Column + Open first lesson
    await page.goto("/journey");
    await expect(page.getByText("Chào hỏi cơ bản trong ngày")).toBeVisible();
    await expect(page.getByRole("button", { name: /Hội thoại nhập vai/i }).first()).toBeVisible();
    await page.getByRole("button", { name: /Góc văn hóa bản xứ/i }).first().click();
    await expect(page.getByText(/Nên làm trong thực tế/i)).toBeVisible();
    await page.getByRole("button", { name: /Bẫy người Việt hay mắc/i }).first().click();
    await expect(page.getByText(/Hay dịch word-by-word/i)).toBeVisible();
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

    // 8. Vocabulary page, Grammar/Kanji N2 Explorer & Mobile responsive check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/vocabulary");
    await expect(
      page.getByRole("heading", { name: /Kho từ vựng & Ngữ âm trực quan/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /Ẩm thực & Nhà hàng/i }).click();
    await expect(
      page.getByRole("button", { name: /Thêm 10 từ chủ đề này vào Flashcards/i })
    ).toBeVisible();

    // Open Word Detail Modal (Stroke order & Pitch Accent)
    await page.getByRole("button", { name: /Chi tiết & Nét viết/i }).first().click();
    await expect(page.getByText(/Phân tích chữ & Luyện viết/i)).toBeVisible();
    await page.getByRole("button", { name: "Đóng chi tiết từ vựng" }).click();

    await page.goto("/grammar");
    await expect(
      page.getByRole("heading", { name: /Ngữ pháp & Kanji \(N5 → N2\)/i })
    ).toBeVisible();
    await expect(page.getByText("〜せいで")).toBeVisible();
    await page.getByRole("button", { name: /Ngữ pháp \(/i }).click();
    await page.getByRole("button", { name: "N2", exact: true }).click();
    await expect(page.getByText("JLPT-N2-ref").first()).toBeVisible();

    // 8b. Writing Studio, Story Mode, Immersion Library, Mini Games, Listening, Cross-Language, Exam Center
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/writing");
    await expect(
      page.getByRole("heading", { name: /Luyện viết theo thứ tự nét/i })
    ).toBeVisible();
    await expect(
      page.getByText(/Bộ thủ cốt lõi & Quy tắc thứ tự nét/i)
    ).toBeVisible();

    await page.goto("/immersion");
    await expect(
      page.getByRole("heading", { name: /Thư viện Tình huống & Ngữ cảnh Thực tế/i })
    ).toBeVisible();
    await expect(page.getByText(/NHK World Tiếng Việt/i).first()).toBeVisible();

    await page.goto("/story");
    await expect(page.getByText("Mùa Thu Ở Tokyo")).toBeVisible();
    await expect(page.getByText(/Đi tàu ở Kyoto và nhận phòng ryokan/i)).toBeVisible();
    await page.getByRole("button", { name: /Vào tình huống ngay/i }).first().click();
    await expect(page.getByText(/Chọn câu trả lời của bạn/i)).toBeVisible();
    await page.getByRole("button", { name: /すみません、電車の乗り場はどこですか/i }).click();
    await expect(page.getByText(/Phản hồi tự nhiên · Đúng ngữ khí!/i)).toBeVisible();
    await page.getByRole("button", { name: /Tiếp tục câu chuyện/i }).click();
    await page.getByRole("button", { name: /Đóng dấu Hanko/i }).click();
    await expect(page.getByText(/Đóng dấu Ấn triện Hanko mới vào Hộ chiếu/i)).toBeVisible();

    await page.goto("/games");
    await expect(
      page.getByRole("heading", { name: /Học qua Mini Games tương tác/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /Chơi ngay/i }).first().click();
    await expect(page.getByText(/Điểm: 0/i)).toBeVisible();

    await page.goto("/listening");
    await expect(
      page.getByRole("heading", { name: /Luyện Nghe chép chính tả & Nói Shadowing/i })
    ).toBeVisible();

    await page.goto("/cross-language");
    await expect(
      page.getByRole("heading", { name: /Học đối chiếu chữ Hán Trung – Nhật/i })
    ).toBeVisible();
    await expect(page.getByText("手紙").first()).toBeVisible();

    await page.goto("/exam");
    await expect(
      page.getByRole("heading", { name: /Trung tâm Luyện thi/i })
    ).toBeVisible();

    await page.goto("/pricing");
    await expect(
      page.getByRole("heading", { name: /Xây nền tảng vững chắc trước/i })
    ).toBeVisible();
    await expect(page.getByText(/Eastory Plus/i)).toBeVisible();

    // 8c. Journey N2 direct unlock + rich episode + situational drill
    await page.goto("/journey");
    await page.getByRole("button", { name: /JLPT N2/i }).click();
    await page.getByRole("button", { name: /Bắt đầu từ khóa này/i }).click();
    await expect(page.getByText(/〜をめぐって/i).first()).toBeVisible();
    await page.getByRole("link", { name: "Bắt đầu" }).first().click();
    await expect(page).toHaveURL(/\/lessons\/lesson-ja-n2-u1-1/);
    await page.getByRole("button", { name: /Bắt đầu luyện tập/i }).click();
    await expect(page.getByText(/Phản xạ tình huống|Sửa lỗi|Đúng ngữ khí|Phân biệt sắc thái/i).first()).toBeVisible();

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
