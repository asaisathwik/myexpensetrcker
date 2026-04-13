import { EventDetailPage } from "@/components/pages/EventDetailPage";

export default async function Page({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  return <EventDetailPage eventId={eventId} />;
}
