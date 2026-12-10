/// <reference types="nativewind/types" />

declare module '*.css';

declare module '*.sql' {
  const source: string;
  export default source;
}
