import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { Connection } from "mongoose";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { AuthModule, UserModule } from "./modules/index.js";
import { SharedModule } from "./common/modules/index.js";

@Module({
  imports: [

    ConfigModule.forRoot({
      envFilePath: [
        '.env.development.local',
        '.env.development'
      ],
      isGlobal: true
    }),

    MongooseModule.forRoot(process.env.DB_URI as string, {
      onConnectionCreate: (connection: Connection) => {
        connection.on('connected', () => console.log('Database connected successfully....'));
        connection.on('open', () => console.log('open'));
        connection.on('disconnected', () => console.log('disconnected'));
        connection.on('reconnected', () => console.log('reconnected'));
        connection.on('disconnecting', () => console.log('disconnecting'));
        return connection;
      },
    }),
    
    AuthModule,
    UserModule,
    SharedModule
  ],
  exports: [],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }