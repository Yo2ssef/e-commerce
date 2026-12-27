import { Injectable, NestInterceptor, ExecutionContext, CallHandler, BadRequestException, mixin } from '@nestjs/common';
import { Observable } from 'rxjs';
import { processUpload } from '../utils/index.js';
import type { Request } from 'express';

export const UploadInterceptor = ({ validation, isRequired = false }: { validation: string[], isRequired?: boolean }) => {
    @Injectable()
    class UploadInterceptor implements NestInterceptor {
        async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
            try {
                const req = context.switchToHttp().getRequest<Request>()
                await processUpload({ req, validation, isRequired })
            } catch (error: any) {
                throw new BadRequestException(error.message)
            }
            return next.handle().pipe();
        }
    }

    return mixin(UploadInterceptor);
}