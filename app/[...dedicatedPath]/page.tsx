import { notFound } from "next/navigation";
import {
  getOccasionByDedicatedPath,
  listAlbums,
} from "@/lib/memories";
import { OccasionTemplatePage } from "../memories/templates/OccasionTemplatePage";

type DedicatedOccasionPageProps = {
  params: Promise<{ dedicatedPath: string[] }>;
};

export default async function DedicatedOccasionPage({
  params,
}: DedicatedOccasionPageProps) {
  const { dedicatedPath } = await params;
  const path = `/${dedicatedPath.join("/")}`;
  const occasion = await getOccasionByDedicatedPath(path);

  if (!occasion) {
    notFound();
  }

  const albums = (await listAlbums()).filter(
    (album) => album.occasion_id === occasion.id
  );

  return <OccasionTemplatePage occasion={occasion} albums={albums} />;
}
