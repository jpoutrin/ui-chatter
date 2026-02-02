/**
 * Mock for remark-gfm to avoid ESM issues in Jest
 */

export default function remarkGfm() {
  return () => {};
}
