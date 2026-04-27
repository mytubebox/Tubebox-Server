import type { Response } from 'express';

export interface ErrorDetail {
  field?: string;
  code?: string;
  message: string;
}

export interface ResponseMetadata {
  timestamp: string;
  requestId?: string;
  version: string;
  page?: number;
  size?: number;
  totalElements?: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  status: number;
  message: string;
  data: T | null;
  errors?: ErrorDetail[];
  metadata: ResponseMetadata;
}

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message: string = 'Success',
  statusCode: number = 200,
  meta: Partial<ResponseMetadata> = {}
) => {
  const metadata: ResponseMetadata = {
    timestamp: new Date().toISOString(),
    version: 'v1',
    ...meta,
  };

  const response: ApiResponse<T> = {
    success: true,
    status: statusCode,
    message,
    data,
    metadata,
  };
  
  return res.status(statusCode).json(response);
};

export const sendError = (
  res: Response,
  message: string,
  statusCode: number = 500,
  errors: ErrorDetail[] = [],
  meta: Partial<ResponseMetadata> = {}
) => {
  const metadata: ResponseMetadata = {
    timestamp: new Date().toISOString(),
    version: 'v1',
    ...meta,
  };

  const response: ApiResponse<null> = {
    success: false,
    status: statusCode,
    message,
    data: null,
    errors: errors.length > 0 ? errors : undefined,
    metadata,
  };
  
  return res.status(statusCode).json(response);
};