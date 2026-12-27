export interface PaginateResponse<T> {
    count: number,
    pages: number,
    page: number,
    limit: number,
    docs: T[] | undefined | null
}