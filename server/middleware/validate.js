import { z } from "zod";

// Request body validation, shared by every route that reads req.body.
//
// validate(schema) checks the SHAPE of the body (which fields are there and their types) and
// answers 400 with a clear message when it's wrong, so a number, list, object or null where the
// code expects text never reaches a controller (where it used to cause a 500). The controllers
// still check the CONTENT (lengths, formats, allowed values), with their own messages.
//
// req.body is left exactly as it was sent: the schemas only check it.

// What each expected type is called in a message
const EXPECTED = {
  string: "text",
  number: "a number",
  int: "a whole number",
  boolean: "true or false",
  array: "a list",
  object: "an object",
};

// ["decisions", 0, "id"] -> "decisions[0].id"
const fieldName = (path) => path.reduce((name, key) => (typeof key === "number" ? `${name}[${key}]` : name ? `${name}.${key}` : String(key)), "");

// One message for the first problem (the client shows it as-is)
function messageFor(issue) {
  const field = fieldName(issue.path);
  if (!field) return "The request body must be a JSON object.";
  // A message set on the schema itself (e.g. for a choice of types) wins
  if (issue.code === "custom" || !issue.message.startsWith("Invalid input")) return issue.message;
  if (issue.code === "invalid_type") {
    // JSON has no undefined, so an undefined input is a field that wasn't sent
    if (issue.input === undefined) return `${field} is required.`;
    return `${field} must be ${EXPECTED[issue.expected] ?? issue.expected}.`;
  }
  return `${field} is invalid.`;
}

// Middleware: 400 unless req.body matches `schema` (no body at all counts as {})
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {}, { reportInput: true });
  if (!result.success) {
    res.status(400);
    throw new Error(messageFor(result.error.issues[0]));
  }
  next();
};

// ---------- Building blocks for the route schemas ----------

// Text (a required field unless .optional())
export const text = () => z.string();
// Text that may also be null (only where the code treats null as "none")
export const optionalNullableText = () => z.string().nullable().optional();
export const textList = () => z.array(z.string());
// A JSON body: unknown fields are allowed (and ignored by the controllers)
export const body = (shape) => z.object(shape);
// true / false, or "true" / "false" from a multipart form
export const flag = (field) =>
  z.union([z.boolean(), z.enum(["true", "false"])], { error: `${field} must be true or false.` });
