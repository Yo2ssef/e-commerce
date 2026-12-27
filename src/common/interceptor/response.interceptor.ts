// import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
// import { response } from 'express';
// import { Observable } from 'rxjs';
// import { map } from 'rxjs/operators';

// export interface Response<T> {
//     message: string;
//     statusCode: number;
//     data?: T;
// }

// @Injectable()
// export class ResponseInterceptor<T> implements NestInterceptor<T, Response<T>> {
//     intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
//         return next.handle().pipe(map(result => {
//             const { message = 'Done.', statusCode = 200, ...data } = result ?? {};
//             response.status(statusCode);
//             return {
//                 message,
//                 statusCode,
//                 data: (Object.keys(data).length && { ...data })
//             };
//         }));
//     }
// }
