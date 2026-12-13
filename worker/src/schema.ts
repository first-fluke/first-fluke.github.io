import { z } from "zod";
import { PRODUCT_IDS } from "../../lib/contact/products";
import { allowedContactEmail, CONTACT_MESSAGE_LIMIT } from "../../lib/contact/policy";

const internalAddress = /(?:^|[^0-9])(?:(?:127|10)\.\d{1,3}|192\.168|169\.254|172\.(?:1[6-9]|2\d|3[01]))(?:\.\d{1,3}){2}(?!\d)|\blocalhost\b|(?:^|[^\da-f:])::1(?![\da-f:])|\b(?:fe80|f[cd][\da-f]{2})::[\da-f:]+/i;

export const ContactFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "이메일을 입력해주세요.")
    .max(254)
    .email("올바른 이메일 형식이 아니에요.")
    .refine(allowedContactEmail),
  message: z
    .string()
    .trim()
    .min(1, "메시지를 입력해주세요.")
    .max(CONTACT_MESSAGE_LIMIT, "메시지가 너무 길어요.")
    .refine((value) => !internalAddress.test(value)),
  agree: z.literal(true, {
    error: "개인정보 수집·이용에 동의해주세요.",
  }),
  product: z.enum(PRODUCT_IDS, { error: "문의 종류를 선택해주세요." }),
  turnstileToken: z.string().max(2048).optional(),
  _hp: z.string().optional(),
});

export type ContactFormValues = z.infer<typeof ContactFormSchema>;
