import { SignupPage } from "@/components/pages/SignupPage";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ joinGroup?: string }>;
}) {
  const { joinGroup } = await searchParams;
  return <SignupPage joinGroupId={joinGroup} />;
}
