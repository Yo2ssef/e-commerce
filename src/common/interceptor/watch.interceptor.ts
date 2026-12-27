import { Injectable, NestInterceptor, ExecutionContext, CallHandler, HttpException, HttpStatus } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, tap, timeout } from 'rxjs/operators';

@Injectable()
export class WatchInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        console.log('Before...');
        const now = Date.now();

        return next.handle().pipe(
            timeout(5000),
            catchError(error => {
                if (error.message === "Timeout has occurred") {
                    return throwError(() => new HttpException(
                        "Request Timeout",
                        HttpStatus.REQUEST_TIMEOUT
                    ));
                }

                return throwError(() => error);
            }),
            tap(() => console.log(`After... ${Date.now() - now}ms`)),
        );
    }
}
