import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '../generated/prisma/client';

export class HttpError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
    readonly reason?: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string) =>
  new HttpError(400, message, 'Bad Request');
export const unauthorized = () => new HttpError(401, 'Unauthorized');

export const notFound: RequestHandler = (req, _res, next) => {
  next(
    new HttpError(404, `Cannot ${req.method} ${req.originalUrl}`, 'Not Found'),
  );
};

export const handleError: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  ) {
    res.status(404).json({ statusCode: 404, message: error.message });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.statusCode).json({
      statusCode: error.statusCode,
      message: error.message,
      ...(error.reason && { error: error.reason }),
    });
    return;
  }
  if (
    error instanceof SyntaxError &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    res.status(400).json({
      statusCode: 400,
      message:
        "Body is not valid JSON but content-type is set to 'application/json'",
    });
    return;
  }
  if (error instanceof URIError && 'status' in error && error.status === 400) {
    res
      .status(400)
      .json({ statusCode: 400, message: error.message, error: 'Bad Request' });
    return;
  }
  res.status(500).json({ statusCode: 500, message: 'Internal server error' });
};
