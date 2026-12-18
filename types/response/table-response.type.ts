export interface TableResponse<TData> {
  code: number;
  message: string;
  data: {
    items: TData[];
    meta: {
      limit: number;
      page: number;
      total: number;
      total_pages: number;
    };
  };
}
