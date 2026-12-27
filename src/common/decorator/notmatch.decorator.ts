import { registerDecorator, ValidationArguments, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";

@ValidatorConstraint({ name: "NonCompareConstraintName", async: false })
class NonCompareConstraintName implements ValidatorConstraintInterface {
    validate(currentValue: string, validationArguments?: ValidationArguments): boolean {
        return currentValue !== (validationArguments?.object as Record<string, unknown>)[validationArguments?.constraints[0]]
    }
    defaultMessage(validationArguments?: ValidationArguments): string {
        return `${validationArguments?.property} must not be match ${validationArguments?.constraints[0]}`
    }
}
export function IsNotMatch(property: string, validationOptions?: ValidationOptions) {
    return (object: Object, propertyName: string) => {
        registerDecorator({
            name: 'isNotMatchWith',
            target: object.constructor,
            propertyName: propertyName,
            constraints: [property],
            ...(validationOptions ? { options: validationOptions } : {}),
            validator: NonCompareConstraintName
        });
    };
}