export interface DataResponse<TData> {
  code: number;
  message: string;
  data: TData;
}
