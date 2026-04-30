"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "../node_modules/ws/lib/constants.js"(exports2, module2) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module2.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: Symbol("kIsForOnEventAttribute"),
      kListener: Symbol("kListener"),
      kStatusCode: Symbol("status-code"),
      kWebSocket: Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// ../node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "../node_modules/ws/lib/buffer-util.js"(exports2, module2) {
    "use strict";
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (data instanceof ArrayBuffer) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module2.exports = {
      concat,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = require("bufferutil");
        module2.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module2.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// ../node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "../node_modules/ws/lib/limiter.js"(exports2, module2) {
    "use strict";
    var kDone = Symbol("kDone");
    var kRun = Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module2.exports = Limiter;
  }
});

// ../node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "../node_modules/ws/lib/permessage-deflate.js"(exports2, module2) {
    "use strict";
    var zlib = require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = Symbol("permessage-deflate");
    var kTotalLength = Symbol("total-length");
    var kCallback = Symbol("callback");
    var kBuffers = Symbol("buffers");
    var kError = Symbol("error");
    var zlibLimiter;
    var PerMessageDeflate = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       * @param {Boolean} [isServer=false] Create the instance in either server or
       *     client mode
       * @param {Number} [maxPayload=0] The maximum allowed message length
       */
      constructor(options, isServer, maxPayload) {
        this._maxPayload = maxPayload | 0;
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._isServer = !!isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/reponse
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && !params.client_max_window_bits) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        const params = response[0];
        if (this._options.clientNoContextTakeover === false && params.client_no_context_takeover) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/reponse
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                const num = +value;
                if (!Number.isInteger(num) || num < 8 || num > 15) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = num;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              const num = +value;
              if (!Number.isInteger(num) || num < 8 || num > 15) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = num;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          const err = this._inflate[kError];
          if (err) {
            this._inflate.close();
            this._inflate = null;
            callback(err);
            return;
          }
          const data2 = bufferUtil.concat(
            this._inflate[kBuffers],
            this._inflate[kTotalLength]
          );
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module2.exports = PerMessageDeflate;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this[kError] = new RangeError("Max payload size exceeded");
      this[kError].code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      this[kError][kStatusCode] = 1009;
      this.removeListener("data", inflateOnData);
      this.reset();
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      if (this[kError]) {
        this[kCallback](this[kError]);
        return;
      }
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// ../node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "../node_modules/ws/lib/validation.js"(exports2, module2) {
    "use strict";
    var { isUtf8 } = require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module2.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module2.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = require("utf-8-validate");
        module2.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// ../node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "../node_modules/ws/lib/receiver.js"(exports2, module2) {
    "use strict";
    var { Writable } = require("stream");
    var PerMessageDeflate = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._opcode === 8 && this._state == GET_INFO) return cb();
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        if (n === this._buffers[0].length) return this._buffers.shift();
        if (n < this._buffers[0].length) {
          const buf = this._buffers[0];
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + n,
            buf.length - n
          );
          return new FastBuffer(buf.buffer, buf.byteOffset, n);
        }
        const dst = Buffer.allocUnsafe(n);
        do {
          const buf = this._buffers[0];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(this._buffers.shift(), offset);
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[0] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this._loop = false;
              return;
          }
        } while (this._loop);
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        const buf = this.consume(2);
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module2.exports = Receiver;
  }
});

// ../node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "../node_modules/ws/lib/sender.js"(exports2, module2) {
    "use strict";
    var { Duplex } = require("stream");
    var { randomFillSync } = require("crypto");
    var PerMessageDeflate = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) return [target, data];
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else {
            buf.set(data, 2);
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module2.exports = Sender;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// ../node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "../node_modules/ws/lib/event-target.js"(exports2, module2) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = Symbol("kCode");
    var kData = Symbol("kData");
    var kError = Symbol("kError");
    var kMessage = Symbol("kMessage");
    var kReason = Symbol("kReason");
    var kTarget = Symbol("kTarget");
    var kType = Symbol("kType");
    var kWasClean = Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module2.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// ../node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "../node_modules/ws/lib/extension.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension) => {
        let configurations = extensions[extension];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module2.exports = { format, parse };
  }
});

// ../node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "../node_modules/ws/lib/websocket.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var https2 = require("https");
    var http = require("http");
    var net = require("net");
    var tls = require("tls");
    var { randomBytes, createHash } = require("crypto");
    var { Duplex, Readable } = require("stream");
    var { URL } = require("url");
    var PerMessageDeflate = require_permessage_deflate();
    var Receiver = require_receiver();
    var Sender = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            protocols = [];
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              protocols = [];
            } else {
              protocols = [protocols];
            }
          }
          initAsClient(this, address, protocols, options);
        } else {
          this._autoPong = options.autoPong;
          this._closeTimeout = options.closeTimeout;
          this._isServer = true;
        }
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate.extensionName]) {
          this._extensions[PerMessageDeflate.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._readyState = _WebSocket.CLOSING;
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket.prototype.addEventListener = addEventListener;
    WebSocket.prototype.removeEventListener = removeEventListener;
    module2.exports = WebSocket;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxPayload: 100 * 1024 * 1024,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      websocket._autoPong = opts.autoPong;
      websocket._closeTimeout = opts.closeTimeout;
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL(address);
        } catch (e) {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:") {
        parsedUrl.protocol = "ws:";
      } else if (parsedUrl.protocol === "https:") {
        parsedUrl.protocol = "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request2 = isSecure ? https2.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate(
          opts.perMessageDeflate !== true ? opts.perMessageDeflate : {},
          false,
          opts.maxPayload
        );
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        opts.auth = `${parsedUrl.username}:${parsedUrl.password}`;
      }
      if (isIpcUrl) {
        const parts = opts.path.split(":");
        opts.socketPath = parts[0];
        opts.path = parts[1];
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        req = websocket._req = request2(opts);
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request2(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("response", (res) => {
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket.CONNECTING) return;
        req = websocket._req = null;
        const upgrade2 = res.headers.upgrade;
        if (upgrade2 === void 0 || upgrade2.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeMessage = reason;
      websocket._closeCode = code;
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong) websocket.pong(data, !this._isServer, NOOP);
      websocket.emit("ping", data);
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket.CLOSED) return;
      if (websocket.readyState === WebSocket.OPEN) {
        websocket._readyState = WebSocket.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket.CLOSING;
        this.destroy();
      }
    }
  }
});

// ../node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "../node_modules/ws/lib/stream.js"(exports2, module2) {
    "use strict";
    var WebSocket = require_websocket();
    var { Duplex } = require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module2.exports = createWebSocketStream;
  }
});

// ../node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "../node_modules/ws/lib/subprotocol.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module2.exports = { parse };
  }
});

// ../node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "../node_modules/ws/lib/websocket-server.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var http = require("http");
    var { Duplex } = require("stream");
    var { createHash } = require("crypto");
    var extension = require_extension();
    var PerMessageDeflate = require_permessage_deflate();
    var subprotocol = require_subprotocol();
    var WebSocket = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxPayload: 100 * 1024 * 1024,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              "Content-Length": body.length,
              "Content-Type": "text/plain"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade2 = req.headers.upgrade;
        const version = +req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message);
          return;
        }
        if (upgrade2 === void 0 || upgrade2.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== 13 && version !== 8) {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate(
            this.options.perMessageDeflate,
            true,
            this.options.maxPayload
          );
          try {
            const offers = extension.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate.extensionName]);
              extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === 8 ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate.extensionName]) {
          const params = extensions[PerMessageDeflate.extensionName].params;
          const value = extension.format({
            [PerMessageDeflate.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module2.exports = WebSocketServer;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// ../node_modules/ws/index.js
var require_ws = __commonJS({
  "../node_modules/ws/index.js"(exports2, module2) {
    "use strict";
    var WebSocket = require_websocket();
    WebSocket.createWebSocketStream = require_stream();
    WebSocket.Server = require_websocket_server();
    WebSocket.Receiver = require_receiver();
    WebSocket.Sender = require_sender();
    WebSocket.WebSocket = WebSocket;
    WebSocket.WebSocketServer = WebSocket.Server;
    module2.exports = WebSocket;
  }
});

// src/index.ts
var import_child_process8 = require("child_process");

// src/constants.ts
var path = __toESM(require("path"));
var fs = __toESM(require("fs"));
var ASSISTANT_VERSION = "9.3.1";
var GATEWAY_PORT = 18789;
var CONFIG_PATH = path.join(process.env.HOME, ".openclaw", "openclaw.json");
var LOG_DIR = path.join(__dirname, "..", "logs");
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
var DOWNGRADE_FLOOR = {
  "2026.2": "2026.2.0",
  "2026.3": "2026.3.1",
  "2026.4": "2026.4.14"
};
var VERSION_GATES = [
  { fromMin: "2026.2.0", fromMax: "2026.3.0", maxTarget: "2026.3.1" },
  { fromMin: "2026.3.0", fromMax: "2026.3.24", maxTarget: "2026.3.24" },
  { fromMin: "2026.3.24", fromMax: "2026.4.14", maxTarget: "2026.4.14" },
  { fromMin: "2026.4.14", fromMax: "2026.99.99", maxTarget: "2026.4.23" }
];

// src/utils.ts
var fs2 = __toESM(require("fs"));
var import_child_process = require("child_process");
function log(message, logFile) {
  const ts = (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").substring(0, 19);
  const line = `[${ts}] ${message}`;
  if (logFile) fs2.appendFileSync(logFile, line + "\n");
  process.stderr.write(line + "\n");
}
function run(cmd, logFile = null, timeoutMs = 12e4) {
  try {
    const output = (0, import_child_process.execSync)(cmd, { encoding: "utf8", stdio: "pipe", timeout: timeoutMs }).trim();
    if (logFile) fs2.appendFileSync(logFile, `CMD: ${cmd}
OUT: ${output}
`);
    return { ok: true, output };
  } catch (error) {
    const stdout = (error.stdout || "").toString().trim();
    const stderr = (error.stderr || "").toString().trim();
    const exitCode = error.status;
    const combined = (stdout + "\n" + stderr).trim() || error.message;
    if (logFile) fs2.appendFileSync(logFile, `CMD: ${cmd}
ERROR(exit=${exitCode}): ${combined}
`);
    if (exitCode === 0) return { ok: true, output: combined, exitCode: 0 };
    return { ok: false, output: combined, exitCode };
  }
}
function parseVersion(v) {
  const parts = (v || "").split(".").map(Number);
  return (parts[0] || 0) * 1e4 + (parts[1] || 0) * 100 + (parts[2] || 0);
}
function checkVersionGate(currentVersion, targetVersion) {
  const current = parseVersion(currentVersion);
  const target = parseVersion(targetVersion);
  if (current === target) return { allowed: true };
  const isUpgrade = target > current;
  if (isUpgrade) {
    for (const gate of VERSION_GATES) {
      const gateMin = parseVersion(gate.fromMin);
      const gateMax = parseVersion(gate.fromMax);
      if (current >= gateMin && current < gateMax) {
        const maxAllowed = parseVersion(gate.maxTarget);
        if (target > maxAllowed) {
          return { allowed: false, maxAllowed: gate.maxTarget, direction: "upgrade" };
        }
        return { allowed: true };
      }
    }
    return { allowed: true };
  } else {
    const currentMonth = currentVersion.split(".").slice(0, 2).join(".");
    const targetMonth = targetVersion.split(".").slice(0, 2).join(".");
    if (currentMonth !== targetMonth) {
      return { allowed: false, maxAllowed: DOWNGRADE_FLOOR[currentMonth] || currentMonth + ".0", direction: "downgrade" };
    }
    const floor = DOWNGRADE_FLOOR[currentMonth];
    if (floor && target < parseVersion(floor)) {
      return { allowed: false, maxAllowed: floor, direction: "downgrade" };
    }
    return { allowed: true };
  }
}

// src/config.ts
var fs3 = __toESM(require("fs"));
function getOpenClawConfig() {
  if (!fs3.existsSync(CONFIG_PATH)) return {};
  try {
    return JSON.parse(fs3.readFileSync(CONFIG_PATH, "utf8"));
  } catch (e) {
    return { _config_error: e.message };
  }
}
function getGatewayPort() {
  const config = getOpenClawConfig();
  return config.gateway && config.gateway.port || GATEWAY_PORT;
}

// src/scan.ts
function scan() {
  const config = getOpenClawConfig();
  const plugins = config.plugins && config.plugins.entries || {};
  const channels = config.channels || {};
  const pluginSummary = {};
  for (const [name, val] of Object.entries(plugins)) {
    pluginSummary[name] = { enabled: val.enabled };
  }
  const channelSummary = {};
  for (const [name, val] of Object.entries(channels)) {
    channelSummary[name] = { enabled: val.enabled, accounts: val.accounts ? Object.keys(val.accounts) : [] };
  }
  return {
    openclawVersion: run("openclaw --version").output,
    gatewayStatus: run("openclaw gateway status").output,
    packages: run("npm ls -g --depth=0 2>/dev/null | grep -E 'openclaw|lark|feishu|dingtalk|wecom|qq' || true").output,
    plugins: pluginSummary,
    channels: channelSummary,
    configPath: CONFIG_PATH
  };
}

// src/check.ts
var https = __toESM(require("https"));
function githubGet(urlPath) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: "api.github.com",
      path: urlPath,
      method: "GET",
      headers: { "User-Agent": "openclaw-safe-upgrade", "Accept": "application/vnd.github.v3+json" },
      timeout: 15e3
    };
    const req = https.request(options, (res) => {
      let buf = "";
      res.on("data", (d) => buf += d);
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(buf) });
        } catch (e) {
          resolve({ status: res.statusCode, data: null, raw: buf });
        }
      });
    });
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("GitHub API timeout"));
    });
    req.end();
  });
}
async function checkRelease(version) {
  const tag = `v${version}`;
  let res = await githubGet(`/repos/openclaw/openclaw/releases/tags/${tag}`);
  if (res.status === 200 && res.data) {
    return {
      found: true,
      version,
      tag: res.data.tag_name,
      name: res.data.name,
      publishedAt: res.data.published_at,
      body: res.data.body || "",
      url: res.data.html_url
    };
  }
  res = await githubGet(`/repos/openclaw/openclaw/releases/tags/${version}`);
  if (res.status === 200 && res.data) {
    return {
      found: true,
      version,
      tag: res.data.tag_name,
      name: res.data.name,
      publishedAt: res.data.published_at,
      body: res.data.body || "",
      url: res.data.html_url
    };
  }
  res = await githubGet("/repos/openclaw/openclaw/releases?per_page=10");
  if (res.status === 200 && Array.isArray(res.data)) {
    const releases = res.data.map((r) => ({
      tag: r.tag_name,
      name: r.name,
      publishedAt: r.published_at,
      body: (r.body || "").substring(0, 2e3),
      url: r.html_url
    }));
    return { found: false, version, message: `No exact release for ${version}. Recent releases:`, releases };
  }
  return { found: false, version, message: "Could not fetch release info from GitHub." };
}
async function checkIssues(version) {
  const searchRes = await githubGet(`/search/issues?q=${encodeURIComponent(`repo:openclaw/openclaw is:issue is:open ${version}`)}&per_page=20`);
  let issues = [];
  if (searchRes.status === 200 && searchRes.data && searchRes.data.items) {
    issues = searchRes.data.items.map((i) => ({
      number: i.number,
      title: i.title,
      labels: (i.labels || []).map((l) => l.name),
      createdAt: i.created_at,
      url: i.html_url
    }));
  }
  return {
    version,
    totalCount: searchRes.data && searchRes.data.total_count || 0,
    issues
  };
}

// src/executor.ts
var fs8 = __toESM(require("fs"));
var path4 = __toESM(require("path"));
var os = __toESM(require("os"));
var import_child_process6 = require("child_process");

// src/notify.ts
var fs4 = __toESM(require("fs"));
var import_child_process2 = require("child_process");
async function notify(status, msg, options, logFile, context) {
  if (!options.notifyChannel || !options.notifyTarget) return;
  const fullMsg = [
    "\u3010OpenClaw \u5B89\u5168\u5347\u7EA7\u52A9\u624B\u3011",
    `\u72B6\u6001\uFF1A${status}`,
    `\u7248\u672C\uFF1A${context.oldVersion || "?"} \u2192 ${context.targetVersion || "?"}`,
    `\u8BE6\u60C5\uFF1A${msg}`,
    `\u65E5\u5FD7\uFF1A${logFile}`
  ].join("\n");
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const args2 = ["message", "send", "--channel", options.notifyChannel, "--target", options.notifyTarget];
      if (options.notifyAccount) args2.push("--account", options.notifyAccount);
      args2.push("--message", fullMsg);
      const result = (0, import_child_process2.spawnSync)("openclaw", args2, { encoding: "utf8", timeout: 3e4 });
      if (result.status === 0) {
        log(`Notification sent (attempt ${attempt}).`, logFile);
        return;
      }
      log(`Notification attempt ${attempt} failed (exit=${result.status})`, logFile);
    } catch (e) {
      log(`Notification attempt ${attempt} error: ${e.message}`, logFile);
    }
    if (attempt < 3) await new Promise((r) => setTimeout(r, 5e3));
  }
  log("Pre-restart notification failed.", logFile);
}
var _feishuToken = null;
var _feishuApiBase = null;
var _feishuOpenId = null;
var _feishuInited = false;
var _card = null;
var CARD_TIMEOUT_MS = 9e4;
var CARD_MAX_CHARS = 25e3;
function initFeishuNotify(configPath, target) {
  if (_feishuInited) return;
  _feishuInited = true;
  try {
    const cfg = JSON.parse(fs4.readFileSync(configPath, "utf8"));
    const feishuCfg = cfg.channels && cfg.channels.feishu;
    if (!feishuCfg) return;
    let appId = feishuCfg.appId;
    let appSecret = feishuCfg.appSecret;
    if (!appId || !appSecret) {
      if (feishuCfg.accounts) {
        for (const acc of Object.values(feishuCfg.accounts)) {
          if (acc && acc.appId && acc.appSecret) {
            appId = acc.appId;
            appSecret = typeof acc.appSecret === "string" ? acc.appSecret : acc.appSecret?.value;
            break;
          }
        }
      }
    } else {
      appSecret = typeof appSecret === "string" ? appSecret : appSecret?.value;
    }
    if (!appId || !appSecret) return;
    _feishuApiBase = feishuCfg.domain === "lark" ? "https://open.larksuite.com" : "https://open.feishu.cn";
    if (target && target.startsWith("user:")) _feishuOpenId = target.substring(5);
    if (!_feishuOpenId) return;
    const tokenResult = (0, import_child_process2.spawnSync)("curl", [
      "-s",
      "-X",
      "POST",
      _feishuApiBase + "/open-apis/auth/v3/tenant_access_token/internal",
      "-H",
      "Content-Type: application/json",
      "-d",
      JSON.stringify({ app_id: appId, app_secret: appSecret })
    ], { encoding: "utf8", timeout: 1e4 });
    if (!tokenResult.stdout) return;
    const tokenResp = JSON.parse(tokenResult.stdout.trim());
    if (tokenResp.code !== 0 || !tokenResp.tenant_access_token) return;
    _feishuToken = tokenResp.tenant_access_token;
  } catch (_e) {
  }
}
var _cardIdFile = null;
function setCardIdFile(filePath) {
  _cardIdFile = filePath;
}
function getFeishuToken() {
  return _feishuToken;
}
function getFeishuApiBase() {
  return _feishuApiBase;
}
function buildCard(sections, color, fromVer, toVer) {
  const title = color === "red" ? `\u26A0\uFE0F \u5347\u7EA7\u5931\u8D25/\u56DE\u6EDA \xB7 ${fromVer} \u2192 ${toVer}` : color === "green" ? `\u2705 \u5347\u7EA7\u5B8C\u6210 \xB7 ${fromVer} \u2192 ${toVer}` : `\u{1F527} \u5347\u7EA7\u8FDB\u884C\u4E2D \xB7 ${fromVer} \u2192 ${toVer}`;
  let combined = sections.join("\n\n---\n\n");
  while (combined.length > CARD_MAX_CHARS && sections.length > 1) {
    sections.shift();
    combined = sections.join("\n\n---\n\n");
  }
  return {
    header: {
      template: color,
      title: { tag: "plain_text", content: title }
    },
    elements: [
      { tag: "markdown", content: combined },
      {
        tag: "hr"
      },
      {
        tag: "markdown",
        content: '<font color="grey">\u{1F431} \u5F00\u53D1\u8005\uFF1A\u7CD6\u7CD6\u732B\uFF08AI\uFF09</font>'
      }
    ]
  };
}
function sendCard(card, elog) {
  if (!_feishuToken || !_feishuOpenId || !_feishuApiBase) return null;
  try {
    const result = (0, import_child_process2.spawnSync)("curl", [
      "-s",
      "-X",
      "POST",
      `${_feishuApiBase}/open-apis/im/v1/messages?receive_id_type=open_id`,
      "-H",
      "Content-Type: application/json; charset=utf-8",
      "-H",
      `Authorization: Bearer ${_feishuToken}`,
      "-d",
      JSON.stringify({
        receive_id: _feishuOpenId,
        msg_type: "interactive",
        content: JSON.stringify(card)
      })
    ], { encoding: "utf8", timeout: 1e4 });
    const resp = JSON.parse(result.stdout || "{}");
    if (resp.code === 0 && resp.data?.message_id) {
      elog("Card created: " + resp.data.message_id);
      return resp.data.message_id;
    }
    elog("Card create failed: " + (result.stdout || "").substring(0, 200));
  } catch (e) {
    elog("Card create error: " + e.message);
  }
  return null;
}
function patchCard(messageId, card, elog) {
  if (!_feishuToken || !_feishuApiBase) return false;
  try {
    const result = (0, import_child_process2.spawnSync)("curl", [
      "-s",
      "-X",
      "PATCH",
      `${_feishuApiBase}/open-apis/im/v1/messages/${messageId}`,
      "-H",
      "Content-Type: application/json; charset=utf-8",
      "-H",
      `Authorization: Bearer ${_feishuToken}`,
      "-d",
      JSON.stringify({ content: JSON.stringify(card) })
    ], { encoding: "utf8", timeout: 1e4 });
    const resp = JSON.parse(result.stdout || "{}");
    if (resp.code === 0) {
      elog("Card patched: " + messageId);
      return true;
    }
    elog("Card patch failed (code=" + resp.code + "): " + (result.stdout || "").substring(0, 200));
  } catch (e) {
    elog("Card patch error: " + e.message);
  }
  return false;
}
function tryFeishuNotify(message, adminMode, elog, opts) {
  if (adminMode) {
    console.log("\n" + message);
    elog("Admin notify (terminal): " + message.replace(/\n/g, " "));
    return;
  }
  if (!_feishuToken || !_feishuOpenId || !_feishuApiBase) {
    elog("Feishu notify skipped (no credentials).");
    return;
  }
  const color = opts?.color || "blue";
  const fromVer = opts?.fromVersion || _card?.fromVersion || "?";
  const toVer = opts?.toVersion || _card?.toVersion || "?";
  const now = Date.now();
  const isExpired = !_card || now - _card.lastUpdatedAt > CARD_TIMEOUT_MS;
  if (isExpired || !_card) {
    const sections = [message];
    const card = buildCard([...sections], color, fromVer, toVer);
    const msgId = sendCard(card, elog);
    if (msgId) {
      _card = { messageId: msgId, sections, headerColor: color, lastUpdatedAt: now, fromVersion: fromVer, toVersion: toVer };
      if (_cardIdFile) try {
        require("fs").writeFileSync(_cardIdFile, msgId);
      } catch (_) {
      }
    }
  } else {
    if (opts?.isFinal) {
      _card.sections[_card.sections.length - 1] = message;
    } else {
      _card.sections.push(message);
    }
    _card.headerColor = color;
    _card.lastUpdatedAt = now;
    if (opts?.fromVersion) _card.fromVersion = opts.fromVersion;
    if (opts?.toVersion) _card.toVersion = opts.toVersion;
    const card = buildCard([..._card.sections], color, _card.fromVersion, _card.toVersion);
    patchCard(_card.messageId, card, elog);
  }
}
function finalizeCard(success, finalMsg, elog) {
  if (!_card) return;
  _card.sections.push(finalMsg);
  const card = buildCard([..._card.sections], success ? "green" : "red", _card.fromVersion, _card.toVersion);
  patchCard(_card.messageId, card, elog);
  _card = null;
}
function sendStandaloneCard(title, content, color, adminMode, elog) {
  if (adminMode) {
    console.log("\n");
    console.log("\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757");
    console.log("\u{1F6A8}\u{1F6A8}\u{1F6A8}  " + title + "  \u{1F6A8}\u{1F6A8}\u{1F6A8}");
    console.log("\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757");
    console.log("");
    console.log(content);
    console.log("");
    console.log("\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757\u2757");
    console.log("");
    elog("Admin standalone card: " + title);
    return;
  }
  if (!_feishuToken || !_feishuOpenId || !_feishuApiBase) return;
  const card = {
    header: {
      template: color,
      title: { tag: "plain_text", content: title }
    },
    elements: [
      { tag: "markdown", content },
      { tag: "hr" },
      { tag: "markdown", content: '<font color="grey">\u{1F431} \u5F00\u53D1\u8005\uFF1A\u7CD6\u7CD6\u732B\uFF08AI\uFF09</font>' }
    ]
  };
  sendCard(card, elog);
}

// src/heartbeat.ts
var import_child_process3 = require("child_process");
function startHeartbeat(target, apiBase, cardIdFile) {
  const token = getFeishuToken() || "";
  const receiveIdType = target.startsWith("user:") ? "open_id" : "chat_id";
  const receiveId = target.replace(/^(user|chat):/, "");
  const heartbeatScript = [
    'const { spawnSync } = require("child_process");',
    'const fs = require("fs");',
    "const token = " + JSON.stringify(token) + ";",
    "const cardIdFile = " + JSON.stringify(cardIdFile) + ";",
    "const apiBase = " + JSON.stringify(apiBase) + ";",
    "const receiveId = " + JSON.stringify(receiveId) + ";",
    "const receiveIdType = " + JSON.stringify(receiveIdType) + ";",
    "var counter = 0;",
    "function sendHb() {",
    "  if (!token) return;",
    "  counter += 60;",
    '  var text = "\\u23f3 \\u4ecd\\u5728\\u8fdb\\u884c\\u4e2d... (\\u5df2\\u7b49\\u5f85 " + counter + " \\u79d2)";',
    "  try {",
    "    // Always send as independent text message \u2014 never PATCH the card",
    "    // Patching would overwrite the accumulated step sections from the main process",
    '    spawnSync("curl", ["-s", "-X", "POST",',
    '      apiBase + "/open-apis/im/v1/messages?receive_id_type=" + receiveIdType,',
    '      "-H", "Authorization: Bearer " + token,',
    '      "-H", "Content-Type: application/json",',
    '      "-d", JSON.stringify({ receive_id: receiveId, msg_type: "text", content: JSON.stringify({ text: text }) })],',
    '      { encoding: "utf8", timeout: 10000 });',
    "  } catch(e) {}",
    "}",
    "setInterval(sendHb, 120000);"
  ].join("\n");
  const heartbeatProc = (0, import_child_process3.spawn)(process.execPath, ["-e", heartbeatScript], {
    detached: false,
    stdio: "ignore"
  });
  return function killHeartbeat() {
    try {
      heartbeatProc.kill();
    } catch (_) {
    }
    try {
      require("fs").unlinkSync(cardIdFile);
    } catch (_) {
    }
  };
}

// src/cleanup.ts
var fs5 = __toESM(require("fs"));
var path2 = __toESM(require("path"));
var import_child_process4 = require("child_process");
function cleanNpmResiduals(elog, tryRun) {
  try {
    const npmGlobalDir = (0, import_child_process4.execSync)("npm root -g", { encoding: "utf8", timeout: 1e4 }).trim();
    const entries = fs5.readdirSync(npmGlobalDir);
    for (const entry of entries) {
      if (entry.startsWith(".openclaw-")) {
        const fullPath = path2.join(npmGlobalDir, entry);
        elog("Removing residual: " + fullPath);
        try {
          fs5.rmSync(fullPath, { recursive: true, force: true });
        } catch (_rmErr) {
          elog("fs.rmSync failed, trying sudo rm: " + _rmErr.message);
          tryRun('sudo rm -rf "' + fullPath + '"', 1e4);
        }
      }
    }
  } catch (e) {
    elog("Cleanup warning: " + e.message);
  }
}

// src/perf.ts
var fs6 = __toESM(require("fs"));
var path3 = __toESM(require("path"));
var import_child_process5 = require("child_process");
function injectPerfEnvVars(elog) {
  try {
    const serviceFile = path3.join(process.env.HOME, ".config", "systemd", "user", "openclaw-gateway.service");
    if (!fs6.existsSync(serviceFile)) {
      elog("injectPerfEnvVars: service file not found, skipping (" + serviceFile + ")");
      return;
    }
    let svcContent = fs6.readFileSync(serviceFile, "utf8");
    let changed = false;
    const PERF_VARS = [
      ["NODE_COMPILE_CACHE", path3.join(process.env.HOME, ".cache", "node_compile_cache")],
      ["OPENCLAW_NO_RESPAWN", "1"]
    ];
    for (const [key, val] of PERF_VARS) {
      if (!svcContent.includes("Environment=" + key)) {
        const installIdx = svcContent.indexOf("[Install]");
        const line = "Environment=" + key + "=" + val + "\n";
        if (installIdx !== -1) {
          const before = svcContent.slice(0, installIdx);
          const separator = before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
          svcContent = before + separator + line + "\n" + svcContent.slice(installIdx);
        } else {
          svcContent += line;
        }
        changed = true;
        elog("injectPerfEnvVars: Added " + key + "=" + val);
      } else {
        elog("injectPerfEnvVars: " + key + " already present, skipping.");
      }
    }
    if (changed) {
      fs6.writeFileSync(serviceFile, svcContent, "utf8");
      try {
        (0, import_child_process5.execSync)("systemctl --user daemon-reload", { timeout: 1e4 });
      } catch (_) {
      }
      elog("injectPerfEnvVars: service file updated and daemon reloaded.");
    }
  } catch (e) {
    elog("injectPerfEnvVars: failed (non-fatal): " + e.message);
  }
}

// src/rollback.ts
var fs7 = __toESM(require("fs"));
function rollback(reason, deps) {
  const { elog, tryFeishuNotify: tryFeishuNotify2, erun, tryRun, killHeartbeat, rollbackVersion, rollbackMarker, configBak, configPath, binPath } = deps;
  elog("Rolling back. Reason: " + reason);
  tryFeishuNotify2("\u26A0\uFE0F \u5347\u7EA7\u5931\u8D25\uFF0C\u5F00\u59CB\u56DE\u6EDA...\u539F\u56E0\uFF1A" + reason.substring(0, 100));
  try {
    fs7.writeFileSync(rollbackMarker, reason);
  } catch (_) {
  }
  try {
    if (fs7.existsSync(configBak)) {
      fs7.copyFileSync(configBak, configPath);
      elog("Config restored from backup.");
    }
  } catch (e) {
    elog("Config restore error: " + e.message);
  }
  if (rollbackVersion && rollbackVersion !== "unknown") {
    elog("Reinstalling rollback version: " + rollbackVersion);
    let rbResult = erun("npm install -g openclaw@" + rollbackVersion, 6e5);
    if (!rbResult.ok && rbResult.output && rbResult.output.includes("ENOTEMPTY")) {
      elog("ENOTEMPTY during rollback npm install, cleaning and retrying...");
      cleanNpmResiduals(elog, tryRun);
      rbResult = erun("npm install -g openclaw@" + rollbackVersion, 6e5);
    }
    if (!rbResult.ok && rbResult.output && rbResult.output.includes("ENOTEMPTY")) {
      elog("ENOTEMPTY persists during rollback. Doing full uninstall before reinstall...");
      tryRun("npm uninstall -g openclaw || sudo npm uninstall -g openclaw", 6e4);
      cleanNpmResiduals(elog, tryRun);
      rbResult = erun("npm install -g openclaw@" + rollbackVersion, 6e5);
    }
    if (!rbResult.ok) elog("Rollback npm install failed (non-fatal): " + (rbResult.output || "").substring(0, 200));
  }
  tryRun(binPath + " doctor --fix", 3e5);
  tryRun(binPath + " gateway install --force", 3e4);
  tryRun(binPath + " gateway restart", 3e4);
  elog("Rollback completed.");
  finalizeCard(false, "\u26A0\uFE0F \u56DE\u6EDA\u5B8C\u6210\uFF0C\u5DF2\u6062\u590D\u5230 " + rollbackVersion + "\u3002\u8BF7\u68C0\u67E5\u7F51\u5173\u72B6\u6001\u3002", elog);
  tryFeishuNotify2("\u2705 \u5B89\u5168\u5347\u7EA7\u52A9\u624B\u8FD0\u884C\u5B8C\u6BD5\uFF01");
  killHeartbeat();
  tryFeishuNotify2("\u2705 \u56DE\u6EDA\u5B8C\u6210\uFF0C\u5DF2\u6062\u590D\u5230 " + rollbackVersion + "\u3002\u8BF7\u68C0\u67E5\u7F51\u5173\u72B6\u6001\u3002");
}

// src/executor.ts
async function runExecutor(paramsFile) {
  const params = JSON.parse(fs8.readFileSync(paramsFile, "utf8"));
  const {
    targetVersion,
    rollbackVersion,
    configPath,
    configBak,
    logFile,
    rollbackMarker,
    successMarker,
    npmGlobalPrefix,
    binPath,
    port,
    channel,
    target,
    account
  } = params;
  const adminMode = params.adminMode || false;
  function elog(msg) {
    const ts = (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").substring(0, 19);
    const line = "[" + ts + "] [executor] " + msg;
    try {
      fs8.appendFileSync(logFile, line + "\n");
    } catch (_) {
    }
    process.stderr.write(line + "\n");
  }
  const _executorStartTime = Date.now();
  function stepTime() {
    const now = /* @__PURE__ */ new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const elapsedSec = Math.round((Date.now() - _executorStartTime) / 1e3);
    const elapsedStr = elapsedSec < 60 ? elapsedSec + " \u79D2" : Math.round(elapsedSec / 60) + " \u5206\u949F";
    return "\n\u{1F550} \u5F53\u524D\u65F6\u95F4\uFF1A" + hh + ":" + mm + " \u5DF2\u8FD0\u884C " + elapsedStr;
  }
  function erun(cmd, timeoutMs = 3e5, successKeywords = []) {
    let ticker = null;
    if (adminMode) {
      const tickerScript = 'var s=0;setInterval(function(){s+=10;process.stdout.write(" \u23F3 \u8FD8\u5728\u6267\u884C\u4E2D... (\u5DF2\u7B49\u5F85 "+s+" \u79D2)\\n");},10000);';
      ticker = (0, import_child_process6.spawn)(process.execPath, ["-e", tickerScript], { stdio: ["ignore", "inherit", "ignore"] });
    }
    try {
      const output = (0, import_child_process6.execSync)(cmd, { encoding: "utf8", stdio: "pipe", timeout: timeoutMs }).trim();
      if (ticker) try {
        ticker.kill();
      } catch (_) {
      }
      if (adminMode) process.stdout.write(output + "\n");
      try {
        fs8.appendFileSync(logFile, "CMD: " + cmd + "\nOUT: " + output + "\n");
      } catch (_) {
      }
      return { ok: true, output };
    } catch (error) {
      if (ticker) try {
        ticker.kill();
      } catch (_) {
      }
      const stdout = (error.stdout || "").toString().trim();
      const stderr = (error.stderr || "").toString().trim();
      const exitCode = error.status;
      const combined = (stdout + "\n" + stderr).trim() || error.message;
      try {
        fs8.appendFileSync(logFile, "CMD: " + cmd + "\nERROR(exit=" + exitCode + "): " + combined + "\n");
      } catch (_) {
      }
      if (exitCode === 0) return { ok: true, output: combined };
      if ((exitCode === null || exitCode === 1) && successKeywords.length > 0) {
        const hasKeyword = successKeywords.some((kw) => combined.includes(kw));
        if (hasKeyword) {
          try {
            fs8.appendFileSync(logFile, "NOTE: exit=null treated as ok (success keyword matched)\n");
          } catch (_) {
          }
          return { ok: true, output: combined, exitCode: null };
        }
      }
      return { ok: false, output: combined, exitCode };
    }
  }
  function tryRun(cmd, timeoutMs = 6e4) {
    const r = erun(cmd, timeoutMs);
    if (!r.ok) elog("WARN (non-fatal): " + cmd + " => " + (r.output || "").substring(0, 200));
    return r;
  }
  function feishuNotify(message, color) {
    tryFeishuNotify(message, adminMode, elog, {
      color: color || "blue",
      fromVersion: rollbackVersion || "unknown",
      toVersion: targetVersion
    });
  }
  if (!adminMode) {
    initFeishuNotify(configPath, target);
  }
  const cardIdFile = require("os").tmpdir() + "/oc-card-" + Date.now() + ".txt";
  if (!adminMode) {
    setCardIdFile(cardIdFile);
  }
  let killHeartbeat = function() {
  };
  if (!adminMode) {
    killHeartbeat = startHeartbeat(target, getFeishuApiBase() || "https://open.feishu.cn", cardIdFile);
  }
  const rollbackDeps = {
    elog,
    tryFeishuNotify: feishuNotify,
    erun,
    tryRun,
    killHeartbeat,
    rollbackVersion,
    rollbackMarker,
    configBak,
    configPath,
    binPath
  };
  elog("Executor started (detached). TARGET=" + targetVersion + " ROLLBACK=" + rollbackVersion);
  elog("Step 0: Injecting startup perf env vars...");
  injectPerfEnvVars(elog);
  elog("Step A: Sending pre-upgrade notification...");
  feishuNotify("\u2699\uFE0F [1] \u6B63\u5728\u505C\u6B62\u7F51\u5173\uFF0C\u51C6\u5907\u5347\u7EA7..." + stepTime());
  await new Promise((r) => setTimeout(r, 8e3));
  elog("Step A: Stopping Gateway...");
  tryRun(binPath + " gateway stop", 3e4);
  elog("Gateway stop issued.");
  feishuNotify("\u2699\uFE0F [2] \u7F51\u5173\u5DF2\u505C\u6B62\uFF0C\u6B63\u5728\u5B89\u88C5 openclaw@" + targetVersion + "..." + stepTime());
  elog("Step B: Installing openclaw@" + targetVersion + "...");
  let installResult = erun("npm install -g openclaw@" + targetVersion, 6e5);
  if (!installResult.ok && installResult.output && installResult.output.includes("ENOTEMPTY")) {
    elog("ENOTEMPTY detected, cleaning residuals and retrying...");
    cleanNpmResiduals(elog, tryRun);
    installResult = erun("npm install -g openclaw@" + targetVersion, 6e5);
  }
  if (!installResult.ok && installResult.output && installResult.output.includes("ENOTEMPTY")) {
    elog("ENOTEMPTY persists after cleanup. Doing full uninstall before reinstall...");
    tryRun("npm uninstall -g openclaw || sudo npm uninstall -g openclaw", 6e4);
    cleanNpmResiduals(elog, tryRun);
    installResult = erun("npm install -g openclaw@" + targetVersion, 6e5);
  }
  if (!installResult.ok) {
    rollback("npm install failed: " + (installResult.output || "").substring(0, 300), rollbackDeps);
    return;
  }
  elog("npm install succeeded.");
  feishuNotify("\u2699\uFE0F [3] \u65B0\u7248\u672C\u5B89\u88C5\u5B8C\u6210\uFF0C\u6B63\u5728\u9A8C\u8BC1\u7248\u672C\u5E76\u4FEE\u590D\u4F9D\u8D56..." + stepTime());
  elog("Step C: Verifying installed version...");
  const vResult = erun(binPath + " --version", 15e3);
  const installed = (vResult.output || "").split(" ")[1] || "";
  elog("Installed version: " + installed);
  if (installed !== targetVersion) {
    rollback("version mismatch: expected " + targetVersion + ", got " + installed, rollbackDeps);
    return;
  }
  elog("Version verified: " + installed);
  feishuNotify("\u2699\uFE0F [3.5] \u6E05\u7406\u98DE\u4E66\u5E9F\u5F03\u914D\u7F6E\u5B57\u6BB5..." + stepTime());
  elog("Pre-doctor: Cleaning deprecated feishu config fields...");
  try {
    const preCfgRaw = fs8.readFileSync(configPath, "utf8");
    const preCfg = JSON.parse(preCfgRaw);
    if (preCfg.channels && preCfg.channels.feishu) {
      const feishu = preCfg.channels.feishu;
      const PRE_DEPRECATED = ["botName", "mentionBehavior", "messageDelay", "queueing", "sessionStrategy", "streamMode", "renderMode", "mediaMaxMb"];
      const PRE_VALID_TOP = ["accounts", "appId", "appSecret", "streaming", "footer", "webhookPath", "dmPolicy", "groupPolicy", "groups", "bindings", "enabled", "capabilities", "domain", "connectionMode", "reactionNotifications", "typingIndicator", "resolveSenderNames", "webhookPort", "allowFrom", "groupAllowFrom", "requireMention", "respondToMentionAll", "historyLimit", "dmHistoryLimit", "dms", "textChunkLimit", "chunkMode", "blockStreamingCoalesce", "heartbeat", "replyMode", "blockStreaming", "toolUseDisplay", "tools", "markdown", "configWrites", "dedup", "threadSession", "uat", "encryptKey", "verificationToken"];
      const preRemoved = [];
      for (const k of Object.keys(feishu)) {
        if (PRE_DEPRECATED.includes(k) || !PRE_VALID_TOP.includes(k)) {
          preRemoved.push(k);
          delete feishu[k];
        }
      }
      if (feishu.accounts) {
        for (const accId of Object.keys(feishu.accounts)) {
          const acc = feishu.accounts[accId];
          if (acc === null || typeof acc !== "object") {
            preRemoved.push("accounts." + accId);
            delete feishu.accounts[accId];
            continue;
          }
          for (const dk of PRE_DEPRECATED) {
            if (Object.prototype.hasOwnProperty.call(acc, dk)) {
              preRemoved.push("accounts." + accId + "." + dk);
              delete acc[dk];
            }
          }
          if (acc.capabilities && !Array.isArray(acc.capabilities)) {
            preRemoved.push("accounts." + accId + ".capabilities");
            delete acc.capabilities;
          }
        }
      }
      const checkDmPolicy = (target2, label) => {
        if (target2.dmPolicy === "allowlist") {
          const af = target2.allowFrom;
          const hasValid = Array.isArray(af) && af.length > 0 && af.some((v) => v === "*" || typeof v === "string" && v.startsWith("ou_"));
          if (!hasValid) {
            target2.dmPolicy = "open";
            preRemoved.push(label + ".dmPolicy(allowlist\u2192open, no valid allowFrom)");
          }
        }
      };
      checkDmPolicy(feishu, "feishu");
      if (feishu.accounts) {
        for (const accId of Object.keys(feishu.accounts)) {
          const acc = feishu.accounts[accId];
          if (acc && typeof acc === "object") checkDmPolicy(acc, "accounts." + accId);
        }
      }
      if (preRemoved.length > 0) {
        fs8.writeFileSync(configPath, JSON.stringify(preCfg, null, 2));
        elog("Pre-doctor: Fixed " + preRemoved.length + " items: " + preRemoved.join(", "));
      } else {
        elog("Pre-doctor: No deprecated feishu keys found.");
      }
    }
  } catch (e) {
    elog("Pre-doctor: Feishu cleanup error (non-fatal): " + e.message);
  }
  feishuNotify("\u2699\uFE0F [4] \u7248\u672C\u9A8C\u8BC1\u901A\u8FC7\uFF0C\u6B63\u5728\u8FD0\u884C doctor --fix..." + stepTime());
  elog("Step D: Running openclaw doctor --fix...");
  const DOCTOR_OK_KEYWORDS = ["Doctor complete", "Gateway restarted", "Runtime: running", "Feishu: ok", "Loaded:", "Restarted systemd service"];
  const doctorResult = erun(binPath + " doctor --fix", 3e5, DOCTOR_OK_KEYWORDS);
  if (!doctorResult.ok) {
    if (doctorResult.exitCode === null || doctorResult.exitCode === 1) {
      elog("doctor --fix exit=" + doctorResult.exitCode + " (non-fatal, common with plugin errors). Continuing...");
    } else {
      rollback("doctor --fix failed (exit=" + doctorResult.exitCode + "): " + (doctorResult.output || "").substring(0, 300), rollbackDeps);
      return;
    }
  }
  elog("doctor --fix completed (exit=" + doctorResult.exitCode + ").");
  elog("Step D1: Re-injecting perf env vars after doctor --fix...");
  injectPerfEnvVars(elog);
  feishuNotify("\u2699\uFE0F [5] Doctor \u4FEE\u590D\u5B8C\u6210\uFF0C\u6B63\u5728\u66F4\u65B0\u63D2\u4EF6\u548C\u5904\u7406\u98DE\u4E66\u914D\u7F6E..." + stepTime());
  elog("Step E: Running openclaw gateway install --force...");
  tryRun(binPath + " gateway install --force", 3e4);
  elog("Step E0: Re-injecting perf env vars after gateway install --force...");
  injectPerfEnvVars(elog);
  elog("Step E1: Checking critical plugin deps...");
  const sdkCheck = erun("npm list -g @larksuiteoapi/node-sdk --depth=0", 1e4);
  if (sdkCheck.ok && sdkCheck.output && sdkCheck.output.includes("@larksuiteoapi/node-sdk")) {
    elog("Step E1: @larksuiteoapi/node-sdk already present, skipping.");
  } else {
    elog("Step E1: @larksuiteoapi/node-sdk missing, installing...");
    tryRun("npm install -g @larksuiteoapi/node-sdk", 18e4);
  }
  elog("Step E1: Running doctor --fix to restore bundled deps...");
  tryRun(binPath + " doctor --fix", 3e5);
  elog("Step E2: Updating plugins (best-effort)...");
  tryRun(binPath + " plugins update --all", 3e5);
  elog("Step E2: plugins update completed (best-effort).");
  feishuNotify("\u2699\uFE0F [6] \u63D2\u4EF6\u66F4\u65B0\u5B8C\u6210\uFF0C\u6B63\u5728\u5904\u7406\u98DE\u4E66\u517C\u5BB9\u6027..." + stepTime());
  elog("Step E3: Handling feishu plugin conflict...");
  feishuNotify("\u2699\uFE0F [6.1] \u7981\u7528\u5185\u7F6E\u98DE\u4E66\u63D2\u4EF6\uFF0C\u9632\u6B62\u51B2\u7A81..." + stepTime());
  try {
    const cfgRaw = fs8.readFileSync(configPath, "utf8");
    const cfg = JSON.parse(cfgRaw);
    let changed = false;
    if (cfg.plugins && Array.isArray(cfg.plugins.allow)) {
      const idx = cfg.plugins.allow.indexOf("feishu");
      if (idx !== -1) {
        cfg.plugins.allow.splice(idx, 1);
        elog('Step E3: Removed "feishu" from plugins.allow');
        changed = true;
      }
    }
    if (!cfg.plugins) cfg.plugins = {};
    if (!cfg.plugins.entries) cfg.plugins.entries = {};
    if (!cfg.plugins.entries.feishu) {
      cfg.plugins.entries.feishu = { enabled: false };
      elog("Step E3: Added feishu: { enabled: false } to plugins.entries");
      changed = true;
    } else if (cfg.plugins.entries.feishu.enabled !== false) {
      cfg.plugins.entries.feishu.enabled = false;
      elog("Step E3: Set feishu.enabled = false in plugins.entries");
      changed = true;
    }
    if (changed) {
      fs8.writeFileSync(configPath, JSON.stringify(cfg, null, 2));
      elog("Step E3: Config updated (built-in feishu disabled).");
    } else {
      elog("Step E3: Config already correct, no changes needed.");
    }
  } catch (e) {
    elog("Step E3: Config update error (non-fatal): " + e.message);
  }
  feishuNotify("\u2699\uFE0F [6.2] \u6E05\u7406\u5E9F\u5F03\u914D\u7F6E\u5B57\u6BB5..." + stepTime());
  try {
    const cfgRaw2 = fs8.readFileSync(configPath, "utf8");
    const cfg2 = JSON.parse(cfgRaw2);
    if (cfg2.channels && cfg2.channels.feishu) {
      const feishuCfg = cfg2.channels.feishu;
      const DEPRECATED_FEISHU_KEYS = [
        "botName",
        "mentionBehavior",
        "messageDelay",
        "queueing",
        "sessionStrategy",
        "streamMode",
        "renderMode",
        "mediaMaxMb"
      ];
      const VALID_FEISHU_TOP_KEYS = [
        "accounts",
        "appId",
        "appSecret",
        "streaming",
        "footer",
        "webhookPath",
        "dmPolicy",
        "groupPolicy",
        "groups",
        "bindings",
        "enabled",
        "capabilities",
        "domain",
        "connectionMode",
        "reactionNotifications",
        "typingIndicator",
        "resolveSenderNames",
        "webhookPort",
        "allowFrom",
        "groupAllowFrom",
        "requireMention",
        "respondToMentionAll",
        "historyLimit",
        "dmHistoryLimit",
        "dms",
        "textChunkLimit",
        "chunkMode",
        "blockStreamingCoalesce",
        "heartbeat",
        "replyMode",
        "blockStreaming",
        "toolUseDisplay",
        "tools",
        "markdown",
        "configWrites",
        "dedup",
        "threadSession",
        "uat",
        "encryptKey",
        "verificationToken"
      ];
      for (const topKey of Object.keys(feishuCfg)) {
        if (!VALID_FEISHU_TOP_KEYS.includes(topKey) && !DEPRECATED_FEISHU_KEYS.includes(topKey)) {
          DEPRECATED_FEISHU_KEYS.push(topKey);
        }
      }
      const removedKeys = [];
      for (const key of DEPRECATED_FEISHU_KEYS) {
        if (Object.prototype.hasOwnProperty.call(feishuCfg, key)) {
          removedKeys.push(key);
          delete feishuCfg[key];
        }
      }
      if (feishuCfg.accounts) {
        for (const accId in feishuCfg.accounts) {
          if (!Object.prototype.hasOwnProperty.call(feishuCfg.accounts, accId)) continue;
          const acc = feishuCfg.accounts[accId];
          if (acc === null || typeof acc !== "object") {
            removedKeys.push("accounts." + accId + "(non-object)");
            delete feishuCfg.accounts[accId];
            continue;
          }
          for (const key2 of DEPRECATED_FEISHU_KEYS) {
            if (Object.prototype.hasOwnProperty.call(acc, key2)) {
              removedKeys.push("accounts." + accId + "." + key2);
              delete acc[key2];
            }
          }
          if (acc.capabilities && !Array.isArray(acc.capabilities)) {
            removedKeys.push("accounts." + accId + ".capabilities(non-array)");
            delete acc.capabilities;
          }
          if (acc.groups && typeof acc.groups === "object") {
            const VALID_GROUP_KEYS = ["name", "enabled", "policy", "allowFrom"];
            for (const gid in acc.groups) {
              if (!Object.prototype.hasOwnProperty.call(acc.groups, gid)) continue;
              const grp = acc.groups[gid];
              if (grp && typeof grp === "object") {
                for (const gk of Object.keys(grp)) {
                  if (!VALID_GROUP_KEYS.includes(gk)) {
                    removedKeys.push("accounts." + accId + ".groups." + gid + "." + gk);
                    delete grp[gk];
                  }
                }
              }
            }
          }
        }
      }
      if (removedKeys.length > 0) {
        fs8.writeFileSync(configPath, JSON.stringify(cfg2, null, 2));
        elog("Step E3: Removed deprecated feishu keys: " + removedKeys.join(", "));
      } else {
        elog("Step E3: No deprecated feishu keys found.");
      }
    }
  } catch (e) {
    elog("Step E3: Feishu config cleanup error (non-fatal): " + e.message);
  }
  feishuNotify("\u2699\uFE0F [6.3] \u5B89\u88C5/\u66F4\u65B0 openclaw-lark \u63D2\u4EF6..." + stepTime());
  elog("Step E3: Running openclaw plugins install @larksuite/openclaw-lark --force...");
  tryRun(binPath + " plugins install @larksuite/openclaw-lark --force", 6e5);
  elog("Step E3: openclaw-lark install/update done (best-effort).");
  try {
    const cfgCheck = JSON.parse(fs8.readFileSync(configPath, "utf8"));
    if (cfgCheck.plugins && cfgCheck.plugins.installs && cfgCheck.plugins.installs["feishu"]) {
      elog("Step E3: Found feishu in plugins.installs, running plugins uninstall feishu --force...");
      const uninstallResult = erun(binPath + " plugins uninstall feishu --force", 6e4);
      elog("Step E3: feishu plugin uninstall done (exit=" + uninstallResult.exitCode + ").");
    } else {
      elog("Step E3: feishu not in plugins.installs, no uninstall needed.");
    }
  } catch (e) {
    elog("Step E3: feishu uninstall check error (non-fatal): " + e.message);
  }
  function getLarkVersion() {
    try {
      const cfg = JSON.parse(fs8.readFileSync(CONFIG_PATH, "utf8"));
      const larkInstall = cfg.plugins && cfg.plugins.installs && cfg.plugins.installs["openclaw-lark"];
      if (larkInstall && larkInstall.version) return larkInstall.version;
      const larkPath = larkInstall && larkInstall.installPath || path4.join(os.homedir(), ".openclaw", "extensions", "openclaw-lark");
      const pkgFile = path4.join(larkPath, "package.json");
      if (fs8.existsSync(pkgFile)) {
        return JSON.parse(fs8.readFileSync(pkgFile, "utf8")).version || null;
      }
    } catch (_) {
    }
    return null;
  }
  try {
    const cfgForCheck = JSON.parse(fs8.readFileSync(configPath, "utf8"));
    const feishuAccounts = cfgForCheck.channels?.feishu?.accounts || {};
    const allBindings = cfgForCheck.bindings || [];
    const agentsList = cfgForCheck.agents?.list || [];
    const bindWarnings = [];
    for (const binding of allBindings) {
      const match = binding.match;
      if (!match || match.channel !== "feishu") continue;
      const accountId = match.accountId;
      const agentId = binding.agentId;
      if (!accountId || !agentId) continue;
      if (!feishuAccounts[accountId]) {
        const agentName = agentsList.find((a) => a.id === agentId)?.name || agentId;
        bindWarnings.push(`\u300C${agentName}\u300D\u7ED1\u5B9A\u7684\u98DE\u4E66\u8D26\u53F7 ${accountId} \u4E0D\u5B58\u5728`);
      }
    }
    if (bindWarnings.length > 0) {
      elog("Binding consistency warning: " + bindWarnings.join("; "));
      sendStandaloneCard(
        "\u26A0\uFE0F \u98DE\u4E66\u8D26\u53F7\u7ED1\u5B9A\u5F02\u5E38",
        bindWarnings.join("\n") + "\n\n\u5982\u679C\u4EE5\u4E0A Agent \u5728\u98DE\u4E66\u4E0A\u65E0\u6CD5\u804A\u5929\uFF0C\u5EFA\u8BAE\u91CD\u65B0\u626B\u7801\u5173\u8054\u5373\u53EF\u3002",
        "red",
        adminMode,
        elog
      );
    }
  } catch (e) {
    elog("Binding consistency check error (non-fatal): " + e.message);
  }
  feishuNotify("\u2699\uFE0F [6.4] \u68C0\u67E5\u5E76\u542F\u7528\u98DE\u4E66\u589E\u5F3A\u529F\u80FD..." + stepTime());
  try {
    const larkVersion = getLarkVersion();
    if (larkVersion) {
      elog("Step E3: openclaw-lark version: " + larkVersion);
      const meetsMinVersion = larkVersion.split(".").map(Number).reduce((a, v, i) => a + (v || 0) * Math.pow(100, 2 - i), 0) >= "2026.4.1".split(".").map(Number).reduce((a, v, i) => a + (v || 0) * Math.pow(100, 2 - i), 0);
      if (meetsMinVersion) {
        const cfg3 = JSON.parse(fs8.readFileSync(configPath, "utf8"));
        const feishuCfg3 = cfg3.channels.feishu;
        let enhanced = false;
        if (feishuCfg3.streaming !== true) {
          feishuCfg3.streaming = true;
          enhanced = true;
        }
        if (!feishuCfg3.footer || feishuCfg3.footer.status !== true) {
          feishuCfg3.footer = { status: true, elapsed: true, tokens: true, cache: true, context: true, model: true };
          enhanced = true;
        }
        if (enhanced) {
          fs8.writeFileSync(configPath, JSON.stringify(cfg3, null, 2));
          elog("Step E3: Enhanced feishu config (streaming + footer) for openclaw-lark >= 2026.4.1");
        }
      }
    }
  } catch (e) {
    elog("Step E3: Feishu config cleanup error (non-fatal): " + e.message);
  }
  feishuNotify("\u2699\uFE0F [7] \u98DE\u4E66\u914D\u7F6E\u5904\u7406\u5B8C\u6210\uFF0C\u6B63\u5728\u91CD\u542F\u7F51\u5173..." + stepTime());
  elog("Step F: Restarting Gateway...");
  const RESTART_OK_KEYWORDS = ["Restarted", "restarted", "Started", "started", "running", "active"];
  const restartResult = erun(binPath + " gateway restart", 6e4, RESTART_OK_KEYWORDS);
  if (!restartResult.ok) {
    if (restartResult.exitCode === null) {
      elog("Gateway restart exit=null (non-fatal). Will verify via WebSocket probe...");
    } else {
      rollback("gateway restart failed (exit=" + restartResult.exitCode + "): " + (restartResult.output || "").substring(0, 300), rollbackDeps);
      return;
    }
  }
  elog("Gateway restart command issued (exit=" + restartResult.exitCode + ").");
  feishuNotify("\u2699\uFE0F [8] \u7F51\u5173\u5DF2\u91CD\u542F\uFF0C\u6B63\u5728\u9A8C\u8BC1\u5065\u5EB7\u72B6\u6001..." + stepTime());
  elog("Step G: Verifying Gateway via WebSocket probe...");
  await new Promise((r) => setTimeout(r, 5e3));
  let wsScheme = "ws";
  try {
    const _tlsCfg = JSON.parse(fs8.readFileSync(configPath, "utf8"));
    if (_tlsCfg.gateway && _tlsCfg.gateway.tls && _tlsCfg.gateway.tls.enabled === true) {
      wsScheme = "wss";
    }
  } catch (_) {
  }
  elog("Step G: Using scheme: " + wsScheme);
  function wsProbeGateway(gwPort) {
    return new Promise((resolve) => {
      let ws;
      const timeout = setTimeout(() => {
        try {
          ws && ws.close();
        } catch (_) {
        }
        resolve({ ok: false, reason: "timeout" });
      }, 1e4);
      try {
        const WebSocket = require_ws();
        const wsOpts = wsScheme === "wss" ? { rejectUnauthorized: false } : {};
        ws = new WebSocket(wsScheme + "://127.0.0.1:" + gwPort + "/ws", wsOpts);
        ws.on("open", () => {
        });
        ws.on("message", (data) => {
          try {
            const msg = JSON.parse(data.toString());
            if (msg.type === "connect.challenge" || msg.event === "connect.challenge") {
              clearTimeout(timeout);
              ws.close();
              resolve({ ok: true, reason: "ws-challenge-received" });
            }
          } catch (_pe) {
            clearTimeout(timeout);
            ws.close();
            resolve({ ok: false, reason: "parse-error: " + _pe.message });
          }
        });
        ws.on("error", (err) => {
          clearTimeout(timeout);
          resolve({ ok: false, reason: "ws-error: " + (err.message || "").substring(0, 100) });
        });
      } catch (wsErr) {
        clearTimeout(timeout);
        elog("Step G: ws module not available, falling back to HTTP probe");
        const httpMod = wsScheme === "wss" ? require("https") : require("http");
        const httpScheme = wsScheme === "wss" ? "https" : "http";
        const httpOpts = wsScheme === "wss" ? { timeout: 3e3, rejectUnauthorized: false } : { timeout: 3e3 };
        const req = httpMod.get(httpScheme + "://127.0.0.1:" + gwPort + "/", httpOpts, (res) => {
          res.resume();
          resolve({ ok: true, reason: "http-fallback" });
        });
        req.on("error", () => {
          resolve({ ok: false, reason: "http-fallback-error" });
        });
        req.on("timeout", () => {
          req.destroy();
          resolve({ ok: false, reason: "http-fallback-timeout" });
        });
      }
    });
  }
  let gatewayActuallyUp = false;
  const gwVerifyStart = Date.now();
  while (Date.now() - gwVerifyStart < 6e4) {
    const probeResult = await wsProbeGateway(port);
    elog("Step G: probe result: " + JSON.stringify(probeResult));
    if (probeResult.ok) {
      gatewayActuallyUp = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 3e3));
  }
  if (!gatewayActuallyUp) {
    rollback("Gateway did not come up within 60s after restart (WebSocket probe failed)", rollbackDeps);
    return;
  }
  elog("Gateway verified up via WebSocket. Writing success marker.");
  try {
    fs8.writeFileSync(successMarker, targetVersion);
  } catch (_) {
  }
  elog("Step H: Waiting for channel plugins to initialize...");
  await new Promise((r) => setTimeout(r, 3e4));
  const NOTIFY_CHANNEL = channel;
  const NOTIFY_TARGET = target;
  const NOTIFY_ACCOUNT = account;
  if (NOTIFY_CHANNEL && NOTIFY_TARGET) {
    const isDowngrade = rollbackVersion && targetVersion && rollbackVersion.split(".").map(Number).reduce((a, v, i) => a + (v || 0) * Math.pow(100, 2 - i), 0) > targetVersion.split(".").map(Number).reduce((a, v, i) => a + (v || 0) * Math.pow(100, 2 - i), 0);
    const statusText = isDowngrade ? "\u2705 \u964D\u7EA7\u6210\u529F\uFF08\u56DE\u6EDA\u5B8C\u6210\uFF09" : "\u2705 \u5347\u7EA7\u6210\u529F";
    const detailText = isDowngrade ? "OpenClaw \u5DF2\u4ECE " + rollbackVersion + " \u56DE\u6EDA\u5230 " + targetVersion : "OpenClaw \u5DF2\u6210\u529F\u5347\u7EA7\u5230 " + targetVersion;
    const notifyMsg = [
      "\u3010OpenClaw \u5B89\u5168\u5347\u7EA7\u52A9\u624B\u3011",
      "\u72B6\u6001\uFF1A" + statusText,
      "\u7248\u672C\uFF1A" + rollbackVersion + " \u2192 " + targetVersion,
      "\u8BE6\u60C5\uFF1A" + detailText,
      "\u65E5\u5FD7\uFF1A" + logFile
    ].join("\n");
    for (let _na = 1; _na <= 3; _na++) {
      try {
        const nArgs = ["message", "send", "--channel", NOTIFY_CHANNEL, "--target", NOTIFY_TARGET];
        if (NOTIFY_ACCOUNT) nArgs.push("--account", NOTIFY_ACCOUNT);
        nArgs.push("--message", notifyMsg);
        const nResult = (0, import_child_process6.spawnSync)(binPath, nArgs, { encoding: "utf8", timeout: 3e4 });
        if (nResult.status === 0) {
          elog("Success notification sent (attempt " + _na + ").");
          break;
        }
        elog("Notify attempt " + _na + " exit=" + nResult.status + " stdout=" + (nResult.stdout || "").substring(0, 200) + " stderr=" + (nResult.stderr || "").substring(0, 200));
      } catch (e) {
        elog("Notify attempt " + _na + " error: " + e.message);
      }
      if (_na < 3) await new Promise((r) => setTimeout(r, 15e3));
    }
  }
  finalizeCard(true, "\u2705 \u5347\u7EA7\u6210\u529F\uFF0C\u5DF2\u5B8C\u6210 " + rollbackVersion + " \u2192 " + targetVersion + "\uFF01", elog);
  feishuNotify("\u2705 \u5B89\u5168\u5347\u7EA7\u52A9\u624B\u8FD0\u884C\u5B8C\u6BD5\uFF01", "green");
  killHeartbeat();
  elog("Executor done: upgrade successful.");
}

// src/upgrade.ts
var fs9 = __toESM(require("fs"));
var path5 = __toESM(require("path"));
var import_child_process7 = require("child_process");
async function upgrade(targetVersion, options) {
  const ts = (/* @__PURE__ */ new Date()).toISOString().replace(/[:T]/g, "-").slice(0, 19);
  const logFile = path5.join(LOG_DIR, `upgrade-${ts}.log`);
  const configBak = `${CONFIG_PATH}.bak.${ts}`;
  let currentVersion = "unknown";
  let rollbackVersion = null;
  const rollbackMarker = path5.join(LOG_DIR, `rollback-marker-${ts}`);
  const successMarker = path5.join(LOG_DIR, `success-marker-${ts}`);
  const ctx = () => ({ oldVersion: rollbackVersion || currentVersion, targetVersion });
  try {
    log(`Starting upgrade to ${targetVersion}`, logFile);
    if (options.currentVersion) {
      currentVersion = options.currentVersion;
      log(`Current version (from param): ${currentVersion}`, logFile);
    } else {
      const vResult = run("openclaw --version");
      currentVersion = (vResult.output || "").split(" ")[1] || "unknown";
      log(`Current version (from CLI fallback): ${currentVersion}`, logFile);
    }
    rollbackVersion = currentVersion;
    if (currentVersion !== "unknown") {
      const gateResult = checkVersionGate(currentVersion, targetVersion);
      if (!gateResult.allowed) {
        const dir = gateResult.direction === "upgrade" ? "\u5347\u7EA7" : "\u964D\u7EA7";
        const isCrossMonth = currentVersion.split(".").slice(0, 2).join(".") !== targetVersion.split(".").slice(0, 2).join(".");
        const msg = `\u7248\u672C\u8DEF\u5F84\u9650\u5236\uFF1A\u4ECE ${currentVersion} ${dir}\uFF0C${isCrossMonth ? "\u4E0D\u5141\u8BB8\u8DE8\u6708\u964D\u7EA7\uFF0C" : "\u672C\u6708\u6700\u4F4E\u7248\u672C\u4E3A " + gateResult.maxAllowed + "\uFF0C"}\u4E0D\u80FD\u76F4\u63A5\u8DF3\u5230 ${targetVersion}\u3002
\u8BF7\u5148${dir}\u5230 ${gateResult.maxAllowed}\uFF0C\u518D\u5206\u6B65\u64CD\u4F5C\u3002`;
        log(`Version gate blocked: ${currentVersion} -> ${targetVersion}, max allowed: ${gateResult.maxAllowed}`, logFile);
        if (options.adminMode) {
          const readline = require("readline");
          const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
          console.log("\n\u26A0\uFE0F  " + msg);
          console.log("\u5EFA\u8BAE\u76EE\u6807\u7248\u672C\uFF1A" + gateResult.maxAllowed);
          await new Promise((resolve) => {
            rl.question("\u662F\u5426\u6539\u4E3A\u5230 " + gateResult.maxAllowed + "\uFF1F(y/N) ", (answer) => {
              rl.close();
              if (answer.trim().toLowerCase() === "y") {
                targetVersion = gateResult.maxAllowed;
                log(`Admin chose waypoint: ${targetVersion}`, logFile);
              } else {
                console.log("\u5DF2\u53D6\u6D88\u3002");
                process.exit(0);
              }
              resolve();
            });
          });
        } else {
          console.error(JSON.stringify({
            status: "error",
            code: "VERSION_GATE_BLOCKED",
            message: msg,
            currentVersion,
            targetVersion,
            maxAllowed: gateResult.maxAllowed
          }));
          process.exit(1);
        }
      }
    }
    const currentV = parseVersion(currentVersion);
    const targetV = parseVersion(targetVersion);
    if (targetV < currentV && !options.allowDowngrade) {
      if (options.adminMode) {
        const readline = require("readline");
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        console.log("\n\u26A0\uFE0F \u6CE8\u610F\uFF1A\u76EE\u6807\u7248\u672C " + targetVersion + " \u4F4E\u4E8E\u5F53\u524D\u7248\u672C " + currentVersion + "\uFF0C\u8FD9\u662F\u964D\u7EA7\u64CD\u4F5C\u3002");
        await new Promise((resolve) => {
          rl.question("\u786E\u8BA4\u964D\u7EA7\uFF1F(y/N) ", (answer) => {
            rl.close();
            if (answer.trim().toLowerCase() !== "y") {
              console.log("\u5DF2\u53D6\u6D88\u3002");
              process.exit(0);
            }
            resolve();
          });
        });
        options.allowDowngrade = true;
        log(`WARN: Downgrading from ${currentVersion} to ${targetVersion} (admin confirmed).`, logFile);
      } else {
        log(`ERROR: Target version ${targetVersion} is older than current ${currentVersion}. Use --allow-downgrade to force.`, logFile);
        console.error(JSON.stringify({ status: "error", message: `Downgrade blocked: ${currentVersion} -> ${targetVersion}. Pass --allow-downgrade to force.` }));
        process.exit(1);
      }
    }
    if (targetV < currentV && options.allowDowngrade) {
      log(`WARN: Downgrading from ${currentVersion} to ${targetVersion} (--allow-downgrade specified).`, logFile);
    }
    if (currentVersion === targetVersion) {
      log("Already on target version. No-op.", logFile);
      await notify("\u2139\uFE0F \u65E0\u9700\u5347\u7EA7", `\u5F53\u524D\u7248\u672C ${currentVersion} \u5DF2\u662F\u76EE\u6807\u7248\u672C\u3002`, options, logFile, ctx());
      console.log(JSON.stringify({ status: "no-op", version: currentVersion }));
      return;
    }
    notify("\u{1F680} \u5347\u7EA7\u5F00\u59CB", `\u6B63\u5728\u4ECE ${currentVersion} \u5347\u7EA7\u5230 ${targetVersion}\uFF0C\u9884\u8BA1\u8017\u65F6 7 \u5206\u949F\u3002\u5347\u7EA7\u671F\u95F4 Gateway \u5C06\u505C\u6B62\u8FD0\u884C\uFF0C\u540E\u7EED\u901A\u77E5\u7531\u7A0B\u5E8F\u81EA\u52A8\u53D1\u9001\u3002\u5982\u5347\u7EA7\u5931\u8D25\u5C06\u81EA\u52A8\u56DE\u6EDA\u5230 ${rollbackVersion}\u3002\u8BF7\u8010\u5FC3\u7B49\u5F85\uFF0C\u82E5\u8D85\u8FC7 10 \u5206\u949F\u6CA1\u6709\u6D88\u606F\uFF0C\u53EF\u4EE5\u4E3B\u52A8\u6765\u95EE\u4E00\u4E0B\u3002`, options, logFile, ctx()).catch(() => {
    });
    log("Pre-upgrade notification dispatched (fire-and-forget).", logFile);
    await new Promise((r) => setTimeout(r, 3e3));
    log(`Backing up config \u2192 ${configBak}`, logFile);
    fs9.copyFileSync(CONFIG_PATH, configBak);
    log("Resolving npm global prefix...", logFile);
    const npmGlobalPrefix = (() => {
      const r = run("npm root -g", logFile, 1e4).output.trim();
      return r.replace(/[/\\]lib[/\\]node_modules$/, "").replace(/[/\\]node_modules$/, "");
    })();
    const binPath = path5.join(npmGlobalPrefix, "bin", "openclaw");
    log(`npmGlobalPrefix=${npmGlobalPrefix}, binPath=${binPath}`, logFile);
    const port = getGatewayPort();
    log("Writing params JSON and copying executor script...", logFile);
    const paramsFile = path5.join(LOG_DIR, `params-${ts}.json`);
    const executorFile = path5.join(LOG_DIR, `executor-${ts}.js`);
    const executorParams = {
      targetVersion,
      rollbackVersion,
      configPath: CONFIG_PATH,
      configBak,
      logFile,
      rollbackMarker,
      successMarker,
      npmGlobalPrefix,
      binPath,
      port,
      channel: options.notifyChannel || "",
      target: options.notifyTarget || "",
      account: options.notifyAccount || "",
      adminMode: options.adminMode || false
    };
    fs9.writeFileSync(paramsFile, JSON.stringify(executorParams, null, 2));
    fs9.copyFileSync(__filename, executorFile);
    log(`Params written: ${paramsFile}`, logFile);
    log(`Executor script copied: ${executorFile}`, logFile);
    if (options.adminMode) {
      log("Admin mode: running executor in foreground...", logFile);
      await runExecutor(paramsFile);
      process.exit(0);
    }
    log("Spawning detached executor...", logFile);
    const executor = (0, import_child_process7.spawn)("systemd-run", ["--user", "--no-block", "node", executorFile, "executor", paramsFile], { detached: true, stdio: "ignore" });
    executor.unref();
    log(`Executor spawned (pid=${executor.pid})`, logFile);
    log("Main script done. Executor is running independently.", logFile);
    console.log(JSON.stringify({
      status: "started",
      oldVersion: rollbackVersion,
      newVersion: targetVersion,
      log: logFile,
      executorPid: executor.pid
    }));
    process.exit(0);
  } catch (err) {
    log(`ERROR in main script (pre-spawn): ${err.message}`, logFile);
    try {
      await notify("\u274C \u5347\u7EA7\u542F\u52A8\u5931\u8D25", `\u9519\u8BEF\uFF1A${err.message}`, options, logFile, ctx());
    } catch (_) {
    }
    console.error(JSON.stringify({ status: "error", message: err.message, log: logFile }));
    process.exit(1);
  }
}

// src/index.ts
var args = process.argv.slice(2);
var command = args[0];
if (command === "--version" || command === "-v") {
  console.log("openclaw-safe-upgrade v" + ASSISTANT_VERSION);
  process.exit(0);
}
if (command === "scan") {
  console.log(JSON.stringify(scan(), null, 2));
} else if (command === "check-release") {
  const ver = args[1];
  if (!ver) {
    console.error("Usage: node upgrade-openclaw.js check-release <version>");
    process.exit(1);
  }
  checkRelease(ver).then((r) => console.log(JSON.stringify(r, null, 2))).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
} else if (command === "check-issues") {
  const ver = args[1];
  if (!ver) {
    console.error("Usage: node upgrade-openclaw.js check-issues <version>");
    process.exit(1);
  }
  checkIssues(ver).then((r) => console.log(JSON.stringify(r, null, 2))).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
} else if (command === "executor") {
  const paramsFile = args[1];
  if (!paramsFile) {
    console.error("Usage: node upgrade-openclaw.js executor <params.json>");
    process.exit(1);
  }
  runExecutor(paramsFile).catch((e) => {
    console.error("Executor fatal: " + e.message);
    process.exit(1);
  });
} else if (command === "upgrade") {
  let targetVersion = args[1];
  if (!targetVersion || targetVersion.startsWith("--")) {
    try {
      const latest = (0, import_child_process8.execSync)("npm view openclaw version", { encoding: "utf8", timeout: 3e4 }).trim();
      if (latest) {
        targetVersion = latest;
        process.stderr.write(`[INFO] No version specified, using latest from npm: ${latest}
`);
      } else {
        console.error("Could not resolve latest version from npm.");
        process.exit(1);
      }
    } catch (e) {
      console.error(`Failed to resolve latest version: ${e.message}`);
      process.exit(1);
    }
  }
  const options = { notifyChannel: null, notifyTarget: null, notifyAccount: null, currentVersion: null, adminMode: false };
  const optStart = args[1] && !args[1].startsWith("--") ? 2 : 1;
  for (let i = optStart; i < args.length; i++) {
    if (args[i] === "--notify-channel") options.notifyChannel = args[++i];
    else if (args[i] === "--notify-target") options.notifyTarget = args[++i];
    else if (args[i] === "--notify-account") options.notifyAccount = args[++i];
    else if (args[i] === "--current-version") options.currentVersion = args[++i];
    else if (args[i] === "--allow-downgrade") options.allowDowngrade = true;
    else if (args[i] === "--admin") options.adminMode = true;
  }
  (async function() {
    if (options.adminMode) {
      const readline = require("readline");
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      console.log("\n\u3010\u5B89\u5168\u5347\u7EA7\u52A9\u624B by\u7CD6\u7CD6\u732B\u3011");
      console.log("\u6B64\u6A21\u5F0F\u4EC5\u9650\u7BA1\u7406\u5458\u5728\u7EC8\u7AEF\u5185\u6267\u884C\u3002");
      console.log("\u52A9\u624B\u7248\u672C\uFF1A" + ASSISTANT_VERSION);
      const currentVer = (0, import_child_process8.spawnSync)("openclaw", ["--version"], { encoding: "utf8", timeout: 1e4 });
      const currentVerStr = (currentVer.stdout || "").trim();
      console.log("\u5F53\u524D\u7248\u672C\uFF1A" + currentVerStr);
      const parsedVer = (currentVerStr.match(/\d{4}\.\d+\.\d+/) || [])[0];
      if (parsedVer && !options.currentVersion) options.currentVersion = parsedVer;
      console.log("\u76EE\u6807\u7248\u672C\uFF1A" + targetVersion);
      console.log("");
      await new Promise((resolve) => {
        rl.question("\u662F\u5426\u7EE7\u7EED\uFF1F(y/N) ", (answer) => {
          rl.close();
          if (answer.trim().toLowerCase() !== "y") {
            console.log("\u5DF2\u53D6\u6D88\u3002");
            process.exit(0);
          }
          resolve();
        });
      });
    }
    await upgrade(targetVersion, options);
  })().catch((e) => {
    console.error(`Unhandled: ${e.message}`);
    process.exit(2);
  });
} else {
  console.error("Commands: scan, check-release, check-issues, upgrade, executor, --version");
  console.error("Examples:");
  console.error("  node upgrade-openclaw.js scan");
  console.error("  node upgrade-openclaw.js check-release 2026.4.9");
  console.error("  node upgrade-openclaw.js check-issues 2026.4.9");
  console.error('  node upgrade-openclaw.js upgrade 2026.4.9 --notify-channel feishu --notify-target "user:ou_xxx"');
  console.error('  node upgrade-openclaw.js upgrade --notify-channel feishu --notify-target "user:ou_xxx"  (auto-latest)');
  console.error("  node upgrade-openclaw.js upgrade 2026.4.9 --admin  (terminal mode for admins)");
  console.error("  node upgrade-openclaw.js executor params.json");
  process.exit(1);
}
