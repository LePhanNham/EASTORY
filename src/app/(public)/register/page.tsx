"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { registerSchema } from "@/lib/validation/schemas";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      setServerError(data.error?.message ?? "Không thể tạo tài khoản.");
      return;
    }
    router.push("/onboarding");
    router.refresh();
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <Card>
        <CardHeader className="space-y-1">
          <Badge variant="primary" className="w-fit">
            Tạo tài khoản mới
          </Badge>
          <CardTitle className="text-2xl">Bắt đầu hành trình Eastory</CardTitle>
          <p className="text-sm text-muted">
            Thiết lập lộ trình cá nhân hóa tiếng Trung hoặc tiếng Nhật chỉ trong 1
            phút.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="displayName" className="text-sm font-medium">
                Tên hiển thị
              </label>
              <Input
                id="displayName"
                placeholder="Ví dụ: Minh Anh"
                {...register("displayName")}
              />
              {errors.displayName ? (
                <p className="text-xs text-danger">{errors.displayName.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                placeholder="ban@example.com"
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-xs text-danger">{errors.email.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium">
                Mật khẩu
              </label>
              <Input
                id="password"
                type="password"
                placeholder="Tối thiểu 6 ký tự"
                {...register("password")}
              />
              {errors.password ? (
                <p className="text-xs text-danger">{errors.password.message}</p>
              ) : null}
            </div>

            {serverError ? (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
                {serverError}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Đang tạo tài khoản..." : "Đăng ký & Tiếp tục"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            Đã có tài khoản?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Đăng nhập
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
