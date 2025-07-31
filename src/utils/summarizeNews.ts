interface SummaryItem {
  "1": string;
  "2": string;
  "3": string;
}

// 백엔드 API에서 받을 최종 데이터 구조
export interface AnalyzedNewsResponse {
  summary: SummaryItem[];
  sentiment: "긍정" | "중립" | "부정";
}

export async function analyzeNews(
  description: string
): Promise<AnalyzedNewsResponse | string> {
  try {
    const res = await fetch("/api/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => null);
      throw new Error(
        errorData?.error || `⚠️ 서버 오류: ${res.status} ${res.statusText}`
      );
    }

    const data: AnalyzedNewsResponse = await res.json();
    if (!data.summary || !data.sentiment) {
      throw new Error(
        "⚠️ OpenAI 서버에서 응답이 없습니다. 잠시 후 다시 시도하세요."
      );
    }

    return data; // 요약과 감정이 모두 포함된 객체
  } catch (error: unknown) {
    console.error("뉴스 분석 요청 실패:", error);

    if (error instanceof Error) {
      return `⚠️ ${error.message}`;
    }

    return "⚠️ 알 수 없는 오류가 발생했습니다.";
  }
}
