import { Injectable, NestInterceptor, ExecutionContext, CallHandler, ContextType } from '@nestjs/common';
import { Observable } from 'rxjs';
import { LanguageEnum } from '../enum/index.js';
import { IAuth } from '../interface/index.js';

@Injectable()
export class LangInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const contextType = context.getType<ContextType>();
        let lang: string | undefined;

        switch (contextType) {
            case 'http':
                const req = context.switchToHttp().getRequest<IAuth>();
                lang = req.headers['accept-language'] ?? req.user?.lang;
                break;
            // case 'ws': 
            //     const client = context.switchToWs().getClient<Socket>();
            //     lang = client.handshake.headers['accept-language'] ?? client.data.user?.lang;
            //     break;
            //
            // case 'graphql': 
            //     const { req } = GqlExecutionContext.create(context).getContext();
            //     lang = req.headers['accept-language'] ?? req.user?.lang;
            //     break;
            // 
            default: return next.handle();
        }
        const isValidLang = Object.values(LanguageEnum).includes(lang as LanguageEnum) ? lang : LanguageEnum.EN
        context.switchToHttp().getRequest<IAuth>().headers["accept-language"] = isValidLang
        return next.handle();
    }
}
