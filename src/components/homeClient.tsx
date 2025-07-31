"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { fetchNews } from "@/utils/fetchNews";
import { analyzeNews, AnalyzedNewsResponse } from "@/utils/summarizeNews";
import ThemeToggle from "@/components/themeToggle";
import ErrorMessage from "@/components/errorMessage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";

import { Loader2 } from "lucide-react";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

const animationStyles = `
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;

interface Article {
  title: string;
  link: string;
  description: string;
  source_name: string;
}

type AnalyzedNewsMap = {
  [key: string]: {
    summary: AnalyzedNewsResponse["summary"][0];
    sentiment: AnalyzedNewsResponse["sentiment"];
  };
};

const categories = [
  "top",
  "sports",
  "technology",
  "business",
  "science",
  "entertainment",
  "health",
  "world",
  "politics",
  "environment",
  "food",
];

export default function HomeClient() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [category, setCategory] = useState("top");
  const [loading, setLoading] = useState(false);
  const [analyzedNews, setAnalyzedNews] = useState<AnalyzedNewsMap>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isSummarized, setIsSummarized] = useState<{ [key: string]: boolean }>(
    {}
  );
  const [loadingSummaries, setLoadingSummaries] = useState<{
    [key: string]: boolean;
  }>({});

  const [indicatorStyles, setIndicatorStyles] = useState({
    width: 0,
    transform: "translateX(0px)",
  });
  const carouselContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadNews() {
      setLoading(true);
      const news = await fetchNews(category);

      if (typeof news[0] === "string") {
        setErrorMessage(news[0]);
        setArticles([]);
      } else {
        setErrorMessage(null);
        setArticles(news);
      }
      setLoading(false);
      setIsSummarized({});
      setAnalyzedNews({});
    }
    loadNews();
  }, [category]);

  useEffect(() => {
    if (carouselContentRef.current) {
      const activeCard = carouselContentRef.current.querySelector(
        `.carousel-item-${category}`
      ) as HTMLElement;

      if (activeCard) {
        const carouselContentRect =
          carouselContentRef.current.getBoundingClientRect();
        const activeCardRect = activeCard.getBoundingClientRect();

        const translateX = activeCardRect.left - carouselContentRect.left;
        const width = activeCardRect.width;

        setIndicatorStyles({
          width: width,
          transform: `translateX(${translateX}px)`,
        });
      }
    }
  }, [category, articles]);

  const handleSummarize = useCallback(
    async (link: string, description: string) => {
      if (!description || description.trim() === "") {
        console.error("요약할 설명이 없습니다.");
        return;
      }

      setLoadingSummaries((prev) => ({ ...prev, [link.toLowerCase()]: true }));
      setIsSummarized((prev) => ({ ...prev, [link.toLowerCase()]: true }));

      try {
        const response = await analyzeNews(description);

        if (typeof response === "string") {
          console.error(response);
          return;
        }

        const summaryItem = response?.summary[0];
        const sentiment = response?.sentiment;

        if (summaryItem && sentiment) {
          setAnalyzedNews((prev) => ({
            ...prev,
            [link.toLowerCase()]: { summary: summaryItem, sentiment },
          }));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingSummaries((prev) => ({
          ...prev,
          [link.toLowerCase()]: false,
        }));
      }
    },
    []
  );

  const handleShowOriginal = useCallback((link: string) => {
    setIsSummarized((prev) => ({ ...prev, [link.toLowerCase()]: false }));
  }, []);

  return (
    <>
      <style>{animationStyles}</style>
      <div className="min-h-screen bg-background px-5 pb-5 w-full max-w-[1920px] mx-auto">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-xl font-mono mt-4 text-foreground">
            NewsMorn - AI요약
          </h1>
          <ThemeToggle />
        </div>

        <Carousel className="w-full mx-auto bg-[#F4F4F5] p-2 rounded-lg dark:bg-[#27272A] relative">
          <div
            className="absolute h-[calc(100%-8px)] top-[4px] bottom-[4px] left-1 rounded-lg bg-white dark:bg-[#09090B] transition-all duration-300 ease-in-out"
            style={{
              width: indicatorStyles.width,
              transform: indicatorStyles.transform,
            }}
          />

          <CarouselContent ref={carouselContentRef} className="-ml-1">
            {categories.map((cat, index) => (
              <CarouselItem
                key={index}
                className={`pl-1 basis-1/2 md:basis-1/5 lg:basis-1/7 carousel-item-${cat}`}
              >
                <Card
                  onClick={() => {
                    if (cat !== category) setCategory(cat);
                  }}
                  className={`w-full h-full cursor-pointer text-center border-none transition-all duration-600 transform hover:scale-105 hover:shadow-lg relative z-10 ${
                    category === cat
                      ? "text-zinc-900 font-mono font-bold dark:text-[#FAFAFA]"
                      : "bg-transparent text-zinc-400 dark:text-[#626268] hover:text-zinc-600 dark:hover:text-[#D1D5DB] hover:font-semibold"
                  }`}
                >
                  <CardContent className="w-full p-0">
                    <span className="text-sm font-mono">
                      {cat.toUpperCase()}
                    </span>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        {loading && (
          <div className="flex justify-center items-center mt-8">
            <Loader2 className="animate-spin w-6 h-6 text-muted-foreground" />
          </div>
        )}

        {!loading && errorMessage && <ErrorMessage message={errorMessage} />}

        {!loading && !errorMessage && articles.length > 0 && (
          <div
            className="font-sans columns-1 md:columns-2 xl:columns-3 gap-4 mt-4"
            style={{ animation: "fadeIn 0.5s ease-out" }}
          >
            {articles.map((article) => {
              const articleLink = article.link.toLowerCase();
              const isLoadingSummary = loadingSummaries[articleLink];
              const analyzedData = analyzedNews[articleLink];
              const isCardSummarized = isSummarized[articleLink];

              return (
                <div
                  key={article.link}
                  className="mb-4 break-inside-avoid rounded-xl border bg-background text-card-foreground shadow"
                >
                  <div className="p-6 pb-0">
                    <p className="text-base font-bold">{article.title}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {article.source_name}
                    </p>
                  </div>

                  <div className="p-6 pt-0 pb-0">
                    {isLoadingSummary ? (
                      <div className="mt-2 bg-primary/4 p-4 rounded-lg border shadow-inner">
                        <h3 className="font-sans text-primary mb-2">
                          <Skeleton
                            width="30%"
                            height={20}
                            borderRadius={8}
                            baseColor="var(--skeleton-base)"
                            highlightColor="var(--skeleton-highlight)"
                            duration={1.2}
                          />
                        </h3>
                        <div className="list-disc list-inside text-sm font-sans text-foreground space-y-1">
                          <Skeleton
                            width="70%"
                            height={20}
                            borderRadius={8}
                            baseColor="var(--skeleton-base)"
                            highlightColor="var(--skeleton-highlight)"
                            duration={1.2}
                          />
                          <Skeleton
                            width="90%"
                            height={20}
                            borderRadius={8}
                            baseColor="var(--skeleton-base)"
                            highlightColor="var(--skeleton-highlight)"
                            duration={1.2}
                          />
                          <Skeleton
                            width="60%"
                            height={20}
                            borderRadius={8}
                            baseColor="var(--skeleton-base)"
                            highlightColor="var(--skeleton-highlight)"
                            duration={1.2}
                          />
                        </div>
                      </div>
                    ) : isCardSummarized && analyzedData ? (
                      <div className="mt-2 p-4 rounded-lg border shadow-inner bg-accent">
                        <h3 className="font-sans text-primary mb-2">
                          <div className="flex justify-between items-center">
                            세줄요약
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                analyzedData.sentiment === "긍정"
                                  ? "bg-green-100 text-green-800"
                                  : analyzedData.sentiment === "중립"
                                  ? "bg-gray-100 text-gray-800"
                                  : "bg-red-100 text-red-800"
                              } dark:${
                                analyzedData.sentiment === "긍정"
                                  ? "bg-green-900 text-green-300"
                                  : analyzedData.sentiment === "중립"
                                  ? "bg-gray-700 text-gray-300"
                                  : "bg-red-900 text-red-300"
                              }`}
                            >
                              감정: {analyzedData.sentiment}{" "}
                              {analyzedData.sentiment === "긍정"
                                ? "😊"
                                : analyzedData.sentiment === "중립"
                                ? "😐"
                                : "😞"}
                            </span>
                          </div>
                        </h3>
                        <ul className="list-disc list-inside text-sm font-sans text-foreground space-y-1">
                          <li>{analyzedData.summary["1"]}</li>
                          <li>{analyzedData.summary["2"]}</li>
                          <li>{analyzedData.summary["3"]}</li>
                        </ul>
                      </div>
                    ) : (
                      <p className="text-sm mt-2 text-foreground">
                        {article.description || "설명이 없습니다."}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col md:flex-row justify-end gap-2 px-6 pb-4">
                    {isCardSummarized ? (
                      <Button
                        className="cursor-pointer bg-background text-foreground border"
                        onClick={() => handleShowOriginal(article.link)}
                      >
                        원문 보기
                      </Button>
                    ) : (
                      article.description && (
                        <Button
                          className="cursor-pointer bg-background text-foreground border"
                          onClick={() =>
                            handleSummarize(article.link, article.description)
                          }
                        >
                          요약하기
                        </Button>
                      )
                    )}
                    <Button
                      className="bg-background text-foreground border"
                      asChild
                    >
                      <a
                        href={article.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        기사 보기
                      </a>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
