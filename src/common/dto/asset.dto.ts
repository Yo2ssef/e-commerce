import { Transform } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';
export class AssetParamsDTO {
    @IsArray()
    @ArrayNotEmpty()
    @IsString({ each: true })
    @MinLength(1, { each: true })
    path: string[];
}

export class AssetQueryDTO {
    @IsOptional()
    @Transform(({ value }) => {
        if (value === "true") return true
        if (value === "false") return false
        return value
    })

    @IsBoolean()
    download: boolean = false;

    @IsOptional()
    @IsString()
    fileName?: string;
}