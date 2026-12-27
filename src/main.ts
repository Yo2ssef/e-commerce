import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module.js";
import { LangInterceptor, WatchInterceptor } from "./common/interceptor/index.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors()

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true
      },
      validationError: { target: false, value: false }
    })
  )

  app.useGlobalInterceptors(new WatchInterceptor(), new LangInterceptor())

  const port = process.env.PORT ?? 3000

  await app.listen(port, () => { console.log(`Server is running http://localhost:${port}....`) });
}
await bootstrap();