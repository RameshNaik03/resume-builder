import { z } from "zod";
import { body, flag, optionalNullableText, text, textList } from "../middleware/validate.js";

// The request body of every route that reads one, used with validate() (middleware/validate.js).
// These check which fields are there and their types only; the controllers check the content.
// A field is required only when the controller can't work without it. null is accepted only
// where the code treats it as "none" (and the client sends it), noted on each field.

const opt = (schema) => schema.optional();

// ---------- Auth ----------

export const registerBody = body({ name: text(), email: text(), password: text() });
export const loginBody = body({ email: text(), password: text() });
export const forgotPasswordBody = body({ email: text() });
export const resetPasswordBody = body({ password: text() });

// ---------- Account ----------

// JSON or multipart (where every field arrives as text)
export const profileBody = body({
  name: opt(text()),
  phone: opt(text()),
  location: opt(text()),
  linkedin: opt(text()),
  github: opt(text()),
  website: opt(text()),
  removeAvatar: opt(flag("removeAvatar")),
});
export const preferencesBody = body({
  theme: opt(text()),
  language: opt(text()),
  defaultTemplate: opt(text()),
  dateFormat: optionalNullableText(), // null = each template's own format
});
export const emailChangeBody = body({ newEmail: text(), currentPassword: text() });
// A missing token is the controller's 400 with code INVALID_TOKEN (the confirm page shows its message)
export const confirmEmailBody = body({ token: opt(text()) });
export const changePasswordBody = body({ currentPassword: text(), newPassword: text() });
export const deleteAccountBody = body({ currentPassword: text(), confirm: text() });

// ---------- Resumes ----------

// The editor sends the whole resume as it loaded it (with _id, timestamps...), so only the
// editable fields are checked, and their entries one level deep (the model's rich text setters
// expect text)
const experienceEntry = body({
  company: opt(text()),
  role: opt(text()),
  subtitle: opt(text()),
  startDate: opt(text()),
  endDate: opt(text()),
  bullets: opt(textList()),
  hiddenBullets: opt(textList()),
});
const educationEntry = body({ school: opt(text()), degree: opt(text()), year: opt(text()) });
const projectEntry = body({ name: opt(text()), description: opt(text()), link: opt(text()) });
const additionalEntry = body({ heading: opt(text()), items: opt(textList()) });
const skillLevelEntry = body({ name: text(), level: z.number() });
const personalInfo = body({
  fullName: opt(text()),
  headline: opt(text()),
  email: opt(text()),
  phone: opt(text()),
  location: opt(text()),
  linkedin: opt(text()),
  github: opt(text()),
  website: opt(text()),
});

export const resumeBody = body({
  title: opt(text()),
  template: opt(text()),
  personalInfo: opt(personalInfo),
  summary: opt(text()),
  experience: opt(z.array(experienceEntry)),
  education: opt(z.array(educationEntry)),
  skills: opt(textList()),
  skillLevels: opt(z.array(skillLevelEntry)),
  projects: opt(z.array(projectEntry)),
  additional: opt(z.array(additionalEntry)),
  design: opt(body({})), // Its fields are checked by the model
});
export const deleteManyBody = body({ resumeIds: opt(textList()), jobIds: opt(textList()) });

// ---------- ATS ----------

const jobFields = { jobDescription: opt(text()), jobTitle: opt(text()) };

// Multipart (fields arrive as text) or JSON
export const analyzeBody = body({ resumeId: opt(text()), originalOf: opt(text()), ...jobFields });
export const optimizeBody = body({
  resumeId: opt(text()),
  parsedResume: opt(body({})), // Cleaned by sanitizeResume
  fileName: opt(text()),
  originalScore: opt(z.number()),
  failedChecks: opt(textList()),
  headerFooterText: opt(textList()),
  ...jobFields,
});
export const reviewBody = body({
  decisions: opt(z.array(body({ id: text(), status: text() }))),
  selectedSkills: opt(textList()),
});

// ---------- Jobs ----------

// The tailoring options (sent as `options`, or at the top level)
const tailorOptionFields = {
  strength: opt(text()),
  featuredSkills: opt(textList()),
  excludedProjects: opt(textList()),
  maxBulletsPerJob: opt(z.number().nullable()), // null = no limit
  template: optionalNullableText(), // null = the default template
  language: opt(text()),
  fitOnePage: opt(z.boolean()),
};
const jobInput = body({
  description: text(),
  analysis: opt(body({}).nullable()), // null or missing = worked out from the description
});

export const analyzeJobBody = body({ jobDescription: text() });
export const tailorOptionsBody = body({ resumeId: text(), job: jobInput });
export const tailorBody = body({
  resumeId: text(),
  job: jobInput,
  options: opt(body(tailorOptionFields)),
  ...tailorOptionFields,
  title: opt(text()),
  replaceJobId: optionalNullableText(), // null = a new version
});
export const confirmSkillBody = body({
  jobId: text(),
  skill: text(),
  note: text(),
  placement: text(),
  target: opt(body({ type: text(), id: text() })),
  bullet: opt(text()),
});
export const declineSkillBody = body({ skill: text() });

// ---------- Cover letters ----------

const letterFields = {
  title: opt(text()),
  recipientName: opt(text()),
  recipientSalutation: opt(text()),
  companyName: opt(text()),
  subject: opt(text()),
  date: opt(text()),
  body: opt(text()),
  tone: opt(text()),
  length: opt(text()),
  language: opt(text()),
  whyCompany: opt(text()),
  achievement: opt(text()),
  companyInterest: opt(text()),
  availability: opt(text()),
  salary: opt(text()),
};

export const createLetterBody = body({ resumeId: text(), jobId: optionalNullableText(), ...letterFields });
export const updateLetterBody = body({ resumeId: opt(text()), jobId: optionalNullableText(), ...letterFields }); // jobId null = unlink
export const generateLetterBody = body({ jobId: text(), resumeId: opt(text()), ...letterFields });
export const regenerateLetterBody = body(letterFields);
export const chooseOpeningBody = body({ index: z.number().int() });
