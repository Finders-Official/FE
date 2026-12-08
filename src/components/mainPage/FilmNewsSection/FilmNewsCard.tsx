import { useRequireAuth } from "@/hooks/mainPage/useRequireAuth";
import { Press } from "@/components/common";

export interface NewsData {
  id: number;
  thumbnail: string;
  link: string;
}

interface FilmNewsCardProps {
  news: NewsData;
}

export default function FilmNewsCard({ news }: FilmNewsCardProps) {
  const { requireAuthNavigate } = useRequireAuth();

  return (
    <Press
      as="div"
      onClick={() =>
        requireAuthNavigate(news.link, undefined, {
          trigger_section: "film_news",
          trigger_element: "content_card",
          trigger_content_id: String(news.id),
        })
      }
      className="relative block h-57.5 w-full cursor-pointer overflow-hidden rounded-[0.625rem]"
    >
      {/* 배경 이미지 */}
      <img
        src={news.thumbnail}
        alt="필름 소식 썸네일"
        className="absolute inset-0 h-57.5 w-full object-cover"
      />
    </Press>
  );
}
