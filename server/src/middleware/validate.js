// validate(schema, 'body' | 'query') parses and replaces the request data with the cleaned result.
module.exports = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) return next(result.error);
  if (source === 'query') {
    // Express 4 allows reassigning req.query; keep parsed values separately for clarity.
    req.validatedQuery = result.data;
  } else {
    req[source] = result.data;
  }
  next();
};
