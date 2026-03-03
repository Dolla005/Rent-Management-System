import { withAuth } from "next-auth/middleware";

export default withAuth({ pages: { signIn: "/login" } });

export const config = {
  matcher: [
    "/dashboard/:path*", "/properties/:path*", "/tenants/:path*",
    "/payments/:path*", "/receipts/:path*", "/settings/:path*",
  ],
};
