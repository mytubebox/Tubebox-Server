
// Handle BigInt serialization for JSON.stringify
// This fixes the "TypeError: Do not know how to serialize a BigInt" error
// commonly found when using Prisma with BigInt fields.
(BigInt.prototype as any).toJSON = function () {
    return this.toString();
};
