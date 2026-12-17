# sdk-logger-structured

Zero-dependency JSON/pretty structured logger with levels, child contexts, and deep field redaction. A TypeScript package for TypeScript SDK primitives, auth, telemetry, and developer tooling that runs locally, with a test suite designed to pass completely offline.

## Problem

Console logs are unparseable and leak secrets. This logger emits JSON entries (or pretty lines) with level filtering, child context binding, and recursive redaction.

## Quickstart

1. Install:

```bash
npm install
```

2. Use it:

```ts
import { Logger } from './src/index';
const log = new Logger();
log.info('started', { port: 3000 });
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Each call builds a `{level, message, timestamp, context, fields}` entry, redacts sensitive keys recursively, and writes through an injectable sink — memory sinks make tests trivial.

## Usage

```ts
const child = log.child({ requestId });
child.warn('slow', { password: 'hidden' });
```

## License

Apache-2.0. See [LICENSE](LICENSE).
