import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface SummaryItem {
  "1": string;
  "2": string;
  "3": string;
}

interface AnalyzedNewsResponse {
  summary: SummaryItem[];
  sentiment: string;
}

const analyzeNewsContent = async (
  description: string
): Promise<AnalyzedNewsResponse> => {
  const prompt = `
당신은 정확한 사실만을 전달하는 뉴스 요약 전문가입니다.
주어진 기사를 다음의 엄격한 규칙에 따라 분석하고 요약해주세요.

1. 요구 사항
요약: 기사 원문에서 **가장 중요한 핵심 사실(Fact)**만을 추출하여 3개의 문장으로 요약합니다.
정확성: 요약 문장에 원문에 없는 내용, 불필요한 수식어, 또는 주관적인 의견을 절대 추가해서는 안 됩니다.
길이: 각 문장은 최대 40자를 넘지 않아야 합니다.
감정 분석: 기사 전체의 객관적인 분위기를 '긍정', '중립', '부정' 중 하나로 신중하게 판단합니다.
언어: 모든 출력 내용은 한국어로만 작성합니다.

2. 출력 형식
출력은 아래 예시와 동일한 구조의 JSON 형식이어야 합니다.
{
  "summary": [
    {
      "1": "첫 번째 문장",
      "2": "두 번째 문장",
      "3": "세 번째 문장"
    }
  ],
  "sentiment": "긍정" // 또는 "중립", "부정"
}`;

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4.1-2025-04-14",
      messages: [
        { role: "system", content: prompt },
        { role: "user", content: description },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 200,
    });

    const content = response.choices[0].message?.content;

    if (!content) {
      console.error("⚠️ OpenAI 응답이 비어 있음.");
      throw new Error("OpenAI 응답이 없습니다.");
    }

    const parsed = JSON.parse(content);
    return parsed as AnalyzedNewsResponse;
  } catch (error) {
    console.error("OpenAI API 요청 실패:", error);
    throw new Error("요약 및 감정을 생성할 수 없습니다.");
  }
};

export async function POST(req: Request) {
  try {
    const { description } = await req.json();

    if (!description || typeof description !== "string") {
      return NextResponse.json(
        { error: "뉴스 내용을 입력해주세요." },
        { status: 400 }
      );
    }

    const analyzedData = await analyzeNewsContent(description);

    return NextResponse.json(analyzedData);
  } catch (error: unknown) {
    console.error("OpenAI API 요청 실패:", error);

    let errorMessage = "요약을 생성할 수 없습니다.";
    let statusCode = 500;

    if (typeof error === "object" && error !== null && "response" in error) {
      const errorResponse = error as { response: { status: number } };
      statusCode = errorResponse.response.status;

      if (statusCode === 429) {
        errorMessage = "API 요청 한도를 초과했습니다. 잠시 후 다시 시도하세요.";
      } else if (statusCode === 401) {
        errorMessage = "OpenAI API 키가 올바르지 않습니다.";
      } else if (statusCode === 403) {
        errorMessage =
          "토큰이 부족하여 요약을 생성할 수 없습니다. 결제를 확인하세요.";
      } else if (statusCode === 500) {
        errorMessage = "OpenAI 서버 오류로 인해 요약을 생성할 수 없습니다.";
      }
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }

    return NextResponse.json({ error: errorMessage }, { status: statusCode });
  }
}
