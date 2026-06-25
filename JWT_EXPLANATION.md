# Understanding JSON Web Tokens (JWT) & Local Implementation

This document explains the concept of JSON Web Tokens (JWT) and details how they are handled, parsed, and validated inside this playground application.

---

## 1. What is a JWT?

A **JSON Web Token (JWT)** is an open standard ([RFC 7519](https://tools.ietf.org/html/rfc7519)) that defines a compact and self-contained way for securely transmitting information between parties as a JSON object. This information can be verified and trusted because it is digitally signed.

A standard JWT consists of three parts separated by dots (`.`):
1. **Header**: Contains the metadata about the token (e.g., token type and signing algorithm).
2. **Payload**: Contains the "claims" (the session data, user identifiers, and metadata).
3. **Signature**: Cryptographically verifies that the header and payload have not been tampered with.

```
[Header (Base64Url)] . [Payload (Base64Url)] . [Signature]
```

---

## 2. JWT Architecture & Structure

### Part 1: Header
The header typically consists of two parts: the type of the token, which is JWT, and the signing algorithm being used, such as HMAC SHA256 (HS256) or RSA (RS256).
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

### Part 2: Payload
The payload contains the **claims**. Claims are statements about an entity (typically, the user) and additional data. There are three types of claims:
- **Registered claims**: Recommended, predefined claims (e.g., `iss` (issuer), `exp` (expiration time), `sub` (subject), `aud` (audience), `iat` (issued at)).
- **Public claims**: Defined by users to share public namespaces.
- **Private claims**: Custom claims created to share information between parties (e.g., `username`, `email`, `role`).
```json
{
  "sub": "1234567890",
  "name": "Emily Johnson",
  "admin": true,
  "iat": 1516239022
}
```

### Part 3: Signature
To create the signature part, the encoded header, the encoded payload, and a secret key are hashed using the specified algorithm.
```javascript
HMACSHA256(
  base64UrlEncode(header) + "." +
  base64UrlEncode(payload),
  secretKey
)
```
The signature is used to verify that the sender of the JWT is who it claims to be and to ensure that the message wasn't changed along the way.

---

## 3. Local Application Implementation

This React sandbox showcases client-side JWT handling without relying on heavy external third-party dependencies.

### Client-Side Decoding

The token parser is implemented in [parseAndDecodeJwt](file:///c:/Users/silva/Desktop/jwt/src/App.jsx#L11). Because standard base64 decoding (`window.atob`) can throw errors when handling URL-safe characters (`-`, `_`) and multibyte UTF-8 strings (such as emojis or non-English characters), the decoder performs the following steps:

1. **Splits the Token**: Breaks the string into three components by splitting on `.`.
2. **Normalizes Base64URL to Base64**:
   - Replaces `-` with `+`
   - Replaces `_` with `/`
3. **Applies UTF-8 Safe Decoding**:
   - Uses `window.atob` to decode the base64 payload into binary.
   - Converts individual characters into percent-encoded hex sequences.
   - Decodes via `decodeURIComponent` to safely capture special characters.

```javascript
// Payload Conversion Snippet
const payloadB64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
const payloadRaw = window.atob(payloadB64);
const payloadDecoded = JSON.parse(
  decodeURIComponent(
    payloadRaw
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  )
);
```

### Sandbox Navigation & Flow
The application has two modes configured via tab selection:

1. **Sandbox Playground Tab**:
   - Simulated login flow using `https://dummyjson.com/auth/login`.
   - On successful credentials, the API responds with an `accessToken` (JWT).
   - The token is stored in the React state (`token`) and automatically parsed by our client-side decoder to render the user profile and split token components.
2. **Paste & Decode JWT Tab**:
   - An interactive playground permitting you to paste *any* custom token string.
   - Highlights claims dynamically using `renderClaimExplanation` in [App.jsx](file:///c:/Users/silva/Desktop/jwt/src/App.jsx).
   - Explains standard claims (e.g., checking if the token expiration claim `exp` is in the past).
