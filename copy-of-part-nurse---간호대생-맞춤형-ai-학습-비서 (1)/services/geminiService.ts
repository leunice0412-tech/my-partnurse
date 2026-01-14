
import { GoogleGenAI, Type } from "@google/genai";
import { NursingProcessReport, MedicalTerm, TermQuiz, QuizQuestion, Flashcard, UserWord } from "../types";

export type SummaryInput = 
  | { type: 'text'; content: string }
  | { type: 'file'; data: string; mimeType: string };

const MAX_TEXT_CHUNK_SIZE = 10000; // 안전한 처리를 위한 텍스트 분할 단위 (아이패드 메모리 고려 하향 조정)

export const getGeminiClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
}

// 텍스트를 적절한 크기로 분할하는 유틸리티
const chunkText = (text: string): string[] => {
  const chunks: string[] = [];
  let currentPos = 0;
  while (currentPos < text.length) {
    // 단어 중간에서 끊기지 않도록 가급적 줄바꿈이나 공백 기준으로 분할 시도
    let endPos = currentPos + MAX_TEXT_CHUNK_SIZE;
    if (endPos < text.length) {
      const lastSpace = text.lastIndexOf(' ', endPos);
      if (lastSpace > currentPos) endPos = lastSpace;
    }
    chunks.push(text.substring(currentPos, endPos));
    currentPos = endPos;
  }
  return chunks;
};

export const generateSummary = async (inputs: SummaryInput[]): Promise<string> => {
  const ai = getGeminiClient();
  const parts: any[] = [
    { text: "당신은 간호학과 전공 지식 정리 전문가입니다. 제공된 강의 내용, 메모, 전공 서적을 분석하여 체계적인 학습 요약 리포트를 작성하세요. 텍스트가 이미지 형태라면 OCR을 수행하여 내용을 파악하세요. 출력 형식은 마크다운(Markdown)을 사용하세요." }
  ];

  for (const input of inputs) {
    if (input.type === 'text') {
      // 텍스트가 너무 길면 첫 번째 청크만 우선 사용하거나 요약 요청 (전체 요약 성능 보장)
      const chunks = chunkText(input.content);
      parts.push({ text: chunks[0] }); 
    } else {
      parts.push({ inlineData: { data: input.data, mimeType: input.mimeType } });
    }
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: { parts },
  });

  return response.text || "";
};

export const extractMedicalTerms = async (contents: (string | { data: string, mimeType: string })[]): Promise<MedicalTerm[]> => {
  const ai = getGeminiClient();
  const allTerms: MedicalTerm[] = [];

  for (const content of contents) {
    if (typeof content === 'string') {
      const textChunks = chunkText(content);
      // 각 청크별로 용어 추출 후 병합
      for (const chunk of textChunks) {
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [{ text: `의학 용어 추출 전문가로서 다음 텍스트에서 핵심 의학 용어와 약어를 추출하세요. JSON 형식으로만 응답하세요.\n\n내용: ${chunk}` }],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  abbreviation: { type: Type.STRING },
                  term: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["abbreviation", "term", "meaning", "description"]
              }
            }
          }
        });
        const result = JSON.parse(response.text || "[]");
        allTerms.push(...result);
      }
    } else {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { text: "이 파일은 간호학과 전공 자료입니다. 파일 내의 텍스트와 표를 분석하여 중요한 의학 용어, 약어, 임상적 의미를 추출해 주세요. 이미지 텍스트라면 OCR을 수행하세요." },
            { inlineData: { data: content.data, mimeType: content.mimeType } }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                abbreviation: { type: Type.STRING },
                term: { type: Type.STRING },
                meaning: { type: Type.STRING },
                description: { type: Type.STRING }
              },
              required: ["abbreviation", "term", "meaning", "description"]
            }
          }
        }
      });
      const result = JSON.parse(response.text || "[]");
      allTerms.push(...result);
    }
  }
  
  // 중복 제거
  return allTerms.filter((term, index, self) =>
    index === self.findIndex((t) => t.term === term.term)
  );
};

export const generateFlashcards = async (contents: (string | { data: string, mimeType: string })[]): Promise<Flashcard[]> => {
  const ai = getGeminiClient();
  const allCards: Flashcard[] = [];

  for (const content of contents) {
    if (typeof content === 'string') {
      const chunks = chunkText(content);
      for (const chunk of chunks.slice(0, 3)) { // 과도한 비용 방지를 위해 주요 청크만 처리
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [{ text: `간호학과 시험 대비 플래시카드를 생성하세요. 질문은 명확하게, 답변은 핵심만 적으세요.\n\n내용: ${chunk}` }],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: { question: { type: Type.STRING }, answer: { type: Type.STRING } }
              }
            }
          }
        });
        allCards.push(...JSON.parse(response.text || "[]"));
      }
    } else {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { text: "제공된 파일에서 핵심 개념을 추출하여 질문-답변 형태의 플래시카드를 만드세요." },
            { inlineData: { data: content.data, mimeType: content.mimeType } }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: { question: { type: Type.STRING }, answer: { type: Type.STRING } }
            }
          }
        }
      });
      allCards.push(...JSON.parse(response.text || "[]"));
    }
  }
  return allCards;
};

export const generateNursingProcess = async (scenario: string): Promise<NursingProcessReport> => {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `간호학과 3학년 대학생 수준으로 상세한 간호과정을 수립해줘. 시나리오: "${scenario}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          assessment: {
            type: Type.OBJECT,
            properties: {
              subjective: { type: Type.ARRAY, items: { type: Type.STRING } },
              objective: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["subjective", "objective"]
          },
          prioritizedDiagnoses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                diagnosis: {
                  type: Type.OBJECT,
                  properties: {
                    priority: { type: Type.INTEGER },
                    diagnosis: { type: Type.STRING },
                    relatedTo: { type: Type.STRING },
                    evidencedBy: { type: Type.STRING },
                    nandaCode: { type: Type.STRING }
                  },
                  required: ["priority", "diagnosis", "relatedTo", "evidencedBy"]
                },
                goals: {
                  type: Type.OBJECT,
                  properties: {
                    longTerm: { type: Type.STRING },
                    shortTerm: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ["longTerm", "shortTerm"]
                },
                plans: {
                  type: Type.OBJECT,
                  properties: {
                    diagnostic: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { action: { type: Type.STRING }, rationale: { type: Type.STRING }, implementation: { type: Type.STRING } } } },
                    therapeutic: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { action: { type: Type.STRING }, rationale: { type: Type.STRING }, implementation: { type: Type.STRING } } } },
                    educational: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { action: { type: Type.STRING }, rationale: { type: Type.STRING }, implementation: { type: Type.STRING } } } }
                  },
                  required: ["diagnostic", "therapeutic", "educational"]
                },
                shortTermEvaluations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      goal: { type: Type.STRING },
                      status: { type: Type.STRING, enum: ["달성", "부분달성", "미달성"] },
                      supportiveData: { type: Type.STRING }
                    },
                    required: ["goal", "status", "supportiveData"]
                  }
                },
                evaluationCriteria: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["diagnosis", "goals", "plans", "shortTermEvaluations", "evaluationCriteria"]
            }
          }
        },
        required: ["assessment", "prioritizedDiagnoses"]
      }
    }
  });
  return JSON.parse(response.text || "{}");
};

export const generateTermQuiz = async (terms: MedicalTerm[]): Promise<TermQuiz[]> => {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `다음 용어들로 퀴즈 5개를 만드세요: ${JSON.stringify(terms.slice(0, 20))}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswerIndex: { type: Type.INTEGER },
            term: { type: Type.STRING },
            explanation: { type: Type.STRING }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
};

export const generateUserWordQuiz = async (words: UserWord[]): Promise<TermQuiz[]> => {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `사용자가 기록한 단어장 목록을 바탕으로 5지선다형 퀴즈 5개를 만드세요. 단어 목록: ${JSON.stringify(words.slice(0, 30))}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswerIndex: { type: Type.INTEGER },
            term: { type: Type.STRING },
            explanation: { type: Type.STRING }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
};

export const generateQuiz = async (subject: string): Promise<QuizQuestion[]> => {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `과목 "${subject}"에 대한 국가고시 스타일 5지선다 문제를 생성하세요.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswerIndex: { type: Type.INTEGER },
            rationale: { type: Type.STRING }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
};
