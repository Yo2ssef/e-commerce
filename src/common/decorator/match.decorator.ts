import { registerDecorator, ValidationArguments, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";

@ValidatorConstraint({ name: "CompareConstraintName", async: false })
class CompareConstraint implements ValidatorConstraintInterface {
    validate(currentValue: string, validationArguments?: ValidationArguments): boolean {
        return currentValue == (validationArguments?.object as Record<string, unknown>)[validationArguments?.constraints[0]]
    }
    defaultMessage(validationArguments?: ValidationArguments): string {
        return `${validationArguments?.property} must match ${validationArguments?.constraints[0]}`
    }
}
export function IsMatch(property: string, validationOptions?: ValidationOptions) {
    return (object: Object, propertyName: string) => {
        registerDecorator({
            name: 'isMatchWith',
            target: object.constructor,
            propertyName: propertyName,
            constraints: [property],
            ...(validationOptions ? { options: validationOptions } : {}),
            validator: CompareConstraint
        });
    };
}