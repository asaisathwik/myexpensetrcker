import { GroupDetailPage } from "@/components/pages/GroupDetailPage";

export default async function Page({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  return <GroupDetailPage groupId={groupId} />;
}
