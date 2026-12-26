"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect } from "react";

// Sau khi sign out, UserButton chỉ soft-navigate → layout server (Menu/Navbar)
// còn kẹt trong Router Cache. Hard reload về trang gốc của app để hiện trang đăng nhập ngay.
const SignedOutRedirect = () => {
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      // window.location không tự thêm basePath như router của Next.
      window.location.href = process.env.NEXT_PUBLIC_BASE_PATH || "/";
    }
  }, [isLoaded, isSignedIn]);

  return null;
};

export default SignedOutRedirect;
