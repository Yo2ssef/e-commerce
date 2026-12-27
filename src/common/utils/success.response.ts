import { IResponse } from "../interface/index.js";

export const successResponse = <T>({
    data,
    statusCode = 200,
    message = "Done.",
}: IResponse = {}): IResponse<T> => {
    return { message, statusCode, data }
}