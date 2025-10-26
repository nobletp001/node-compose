export interface ApiResponse<T = unknown> {
  status: "success" | "error";
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export const success = <T>(
  res: import("express").Response,
  message: string,
  data?: T,
  code = 200
) => res.status(code).json({ status: "success", message, ...(data !== undefined && { data }) });

export const error = (
  res: import("express").Response,
  message: string,
  code = 400,
  opts?: { errors?: Record<string, string[]>; data?: unknown }
) =>
  res.status(code).json({
    status: "error",
    message,
    ...(opts?.errors && { errors: opts.errors }),
    ...(opts?.data !== undefined && { data: opts.data })
  });
