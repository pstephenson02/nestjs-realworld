import { json, text, urlencoded, type RequestHandler } from 'express';
import { HttpError } from './errors';

declare module 'express-serve-static-core' {
  interface Locals {
    unsupportedMediaType?: boolean;
  }
}

const bodyMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const parsers = new Map<string, RequestHandler>([
  ['application/json', json({ strict: false, limit: '1mb' })],
  [
    'application/x-www-form-urlencoded',
    urlencoded({ extended: false, limit: '1mb' }),
  ],
  ['text/plain', text({ limit: '1mb' })],
]);

export const parseRequestBody: RequestHandler = (req, res, next) => {
  if (!bodyMethods.has(req.method)) {
    next();
    return;
  }
  const {
    'content-length': length,
    'content-type': contentType,
    'transfer-encoding': encoding,
  } = req.headers;
  const hasBody = Boolean(encoding || (length && length !== '0'));
  // An empty action skips parsing only for bare JSON or no content type.
  if (!hasBody && (!contentType || contentType === 'application/json')) {
    next();
    return;
  }
  const mediaType = contentType?.split(';', 1)[0].trim().toLowerCase();
  const parse = mediaType && parsers.get(mediaType);
  if (!parse) {
    // Unlike malformed JSON, unsupported media only fails a matched route.
    res.locals.unsupportedMediaType = true;
    next();
    return;
  }
  if (!hasBody && mediaType === 'application/json') {
    next(
      new HttpError(
        400,
        "Body cannot be empty when content-type is set to 'application/json'",
      ),
    );
    return;
  }
  parse(req, res, next);
};

export const requireSupportedMediaType: RequestHandler = (_req, res, next) => {
  if (res.locals.unsupportedMediaType) {
    next(new HttpError(415, 'Unsupported Media Type'));
    return;
  }
  next();
};
