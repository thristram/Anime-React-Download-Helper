class UniqueIdHelper {
    generateNumericIdBaseOnId(n){
      if (n < 1 || n > 999999999) {
          throw new Error("Input must be between 1 and 999,999,999");
      }
  
      // Prime number larger than max input
      const P = 1000000007;
  
      // Secret constants (co-prime with P)
      const A = 1580030173; // large odd number
      const B = 59260789;   // another large number
  
      // Multiply, add, then modulo prime
      let obfuscated = (BigInt(n) * BigInt(A) + BigInt(B)) % BigInt(P);
  
      // Ensure output > 0
      if (obfuscated === 0n) obfuscated = 1n;
  
      return Number(obfuscated);
    }
  }
  let uniqueIdHelper = new UniqueIdHelper();
  export default uniqueIdHelper;