import "next-auth";

declare module "next-auth" {
  interface User {
    workspaceId: string;
    role: string;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      workspaceId: string;
      role: string;
    };
  }
}
