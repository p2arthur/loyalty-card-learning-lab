import type { Response } from "express";

export const HttpStatus = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
};
export function ok<T>(res: Response<T>, data: T): Response {
  return res.status(HttpStatus.OK).json(data);
}

export function created<T>(res: Response<T>, data: T): Response {
  return res.status(HttpStatus.CREATED).json(data);
}
