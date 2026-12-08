import { z } from "zod";
export const nutritionDraftInput = z.object({ hb: z.number().positive().max(25).nullable(), trimester: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable(), preferences: z.string().max(1000), restrictions: z.string().max(1000), language: z.enum(["en", "hi", "mr"]) }).strict();
export type NutritionDraftInput = z.infer<typeof nutritionDraftInput>;
export const planSchema = z.object({ plan: z.string().trim().min(1).max(10000) }).strict();
const draftPoint = z.string().trim().min(18).max(600).regex(/[.!?।]$/u);
export const generatedPlanSchema = z.object({
  meals: draftPoint,
  preferences: draftPoint,
  restrictions: draftPoint,
}).strict();
export const generatedPlanFormat = {
  type: "object",
  properties: { meals: { type: "string" }, preferences: { type: "string" }, restrictions: { type: "string" } },
  required: ["meals", "preferences", "restrictions"],
  additionalProperties: false,
};
const copy = {
  en: { missing: "hemoglobin not provided", recorded: "recorded hemoglobin requires clinical interpretation", intro: "General educational draft", stages: ["Trimester not recorded — confirm pregnancy stage.", "Discuss food tolerance and nausea with the clinician.", "Review dietary variety and recorded weight trend with the clinician.", "Review meal tolerance and ongoing pregnancy needs with the clinician."], meals: "Discuss usual meals, safe food and water, and suitable sources of protein, vegetables, fruit and grains. Select foods only after checking allergies and dietary restrictions.", preferences: "Food preferences to verify", restrictions: "Restrictions to verify", unknown: "Not recorded — ask the patient", caution: "Dietary guidance does not replace evaluation or treatment of pregnancy complications. Doctor must approve before sharing." },
  hi: { missing: "हीमोग्लोबिन उपलब्ध नहीं है", recorded: "दर्ज हीमोग्लोबिन की चिकित्सकीय समीक्षा आवश्यक है", intro: "सामान्य शैक्षिक मसौदा", stages: ["तिमाही दर्ज नहीं है — गर्भावस्था की अवधि की पुष्टि करें।", "मतली और भोजन सहन करने की क्षमता पर डॉक्टर से चर्चा करें।", "भोजन की विविधता और दर्ज वजन की समीक्षा करें।", "भोजन सहन करने की क्षमता और गर्भावस्था की जरूरतों की समीक्षा करें।"], meals: "सामान्य भोजन, सुरक्षित पानी, प्रोटीन, सब्जियों, फलों और अनाज के उपयुक्त स्रोतों पर चर्चा करें। एलर्जी और आहार प्रतिबंधों की जाँच के बाद ही भोजन चुनें।", preferences: "जाँचने योग्य भोजन पसंद", restrictions: "जाँचने योग्य आहार प्रतिबंध", unknown: "दर्ज नहीं — मरीज से पूछें", caution: "आहार सलाह गर्भावस्था की जटिलताओं की जाँच या उपचार का विकल्प नहीं है। साझा करने से पहले डॉक्टर की स्वीकृति आवश्यक है।" },
  mr: { missing: "हिमोग्लोबिन नोंदलेले नाही", recorded: "नोंदवलेल्या हिमोग्लोबिनचे वैद्यकीय मूल्यमापन आवश्यक आहे", intro: "सामान्य शैक्षणिक मसुदा", stages: ["त्रैमासिक नोंदलेले नाही — गर्भावस्थेचा कालावधी निश्चित करा.", "मळमळ आणि अन्न सहन होण्याबाबत डॉक्टरांशी चर्चा करा.", "आहारातील विविधता आणि नोंदवलेले वजन तपासा.", "अन्न सहन होणे आणि गर्भावस्थेतील गरजांचा आढावा घ्या."], meals: "नेहमीचा आहार, सुरक्षित पाणी, प्रथिने, भाज्या, फळे आणि धान्यांचे योग्य स्रोत याबाबत चर्चा करा. अॅलर्जी आणि आहारातील निर्बंध तपासूनच अन्न निवडा.", preferences: "तपासावयाच्या आहार पसंती", restrictions: "तपासावयाचे आहार निर्बंध", unknown: "नोंद नाही — रुग्णाला विचारा", caution: "आहार सल्ला गर्भावस्थेतील गुंतागुंतींच्या तपासणी किंवा उपचाराचा पर्याय नाही. शेअर करण्यापूर्वी डॉक्टरांची मान्यता आवश्यक आहे." },
};
export function generalNutritionDraft(input: NutritionDraftInput): string {
  const t = copy[input.language];
  // Preserve patient-entered preferences as unverified input, not inferred safe foods.
  return [`${t.intro} — ${input.hb === null ? t.missing : t.recorded}.`, t.stages[input.trimester ?? 0], t.meals, `${t.preferences}: ${input.preferences.trim() || t.unknown}`, `${t.restrictions}: ${input.restrictions.trim() || t.unknown}`, t.caution].join("\n\n");
}
