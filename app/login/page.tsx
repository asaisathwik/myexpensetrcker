import { LoginPage } from "@/components/pages/LoginPage";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ joinGroup?: string }>;
}) {
  const { joinGroup } = await searchParams;
  return <LoginPage joinGroupId={joinGroup} />;
}
