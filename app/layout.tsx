import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import "@fontsource/noto-serif-sc/400.css";
import "@fontsource/noto-serif-sc/600.css";
import AppNav from "@/components/AppNav";
import { literata, notoSans } from "@/lib/fonts";
import { createClient } from "@/utils/supabase/server";

export const metadata: Metadata = {
  title: "ChineseDuDu (中文读读)",
  description: "Learn a language by reading a story you want to finish.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const theme = (await cookies()).get("theme")?.value;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("chinese_profiles").select("target_language").eq("id", user.id).maybeSingle()
    : { data: null };

  return (
    <html
      lang="en"
      data-theme={theme === "light" || theme === "dark" ? theme : undefined}
      className={`${literata.variable} ${notoSans.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh">
        <AppNav language={user ? profile?.target_language || "zh-CN" : null}>{children}</AppNav>
      </body>
    </html>
  );
}
