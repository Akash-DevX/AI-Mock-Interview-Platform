import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

export const metadata = { title: "AI Interview Platform", description: "AI-powered mock interview preparation" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AuthProvider>{children}</AuthProvider></body></html>;
}
