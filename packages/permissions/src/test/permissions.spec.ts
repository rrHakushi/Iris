import "reflect-metadata"
import { describe, it, expect } from "bun:test"
import { Reflector } from "@nestjs/core"
import { ExecutionContext } from "@nestjs/common"
import {
  IRISBitField,
  BitField,
  IRISFlags,
  DEFAULT_PERMISSIONS,
  hasPermission,
} from "../index"
import {
  RequirePermissions,
  Permissions,
  PERMISSIONS_KEY,
  PermissionsMetadata,
} from "../nestjs/permissions.decorator"
import { PermissionsGuard, RequestWithUser } from "../nestjs/permissions.guard"

describe("@NamelessLiberty/permissions", () => {
  describe("IRISFlags", () => {
    it("should define ADMINISTRATOR as a positive BigInt bitmask", () => {
      expect(typeof IRISFlags.ADMINISTRATOR).toBe("bigint")
      expect(IRISFlags.ADMINISTRATOR).toBe(1n << 0n)
    })

    it("should define SDUI_ELYSIA_CALLS as a positive BigInt bitmask", () => {
      expect(typeof IRISFlags.SDUI_ELYSIA_CALLS).toBe("bigint")
      expect(IRISFlags.SDUI_ELYSIA_CALLS).toBe(1n << 1n)
    })

    it("should have empty DEFAULT_PERMISSIONS", () => {
      expect(DEFAULT_PERMISSIONS).toEqual([])
    })
  })

  describe("IRISBitField", () => {
    it("should initialize an empty bitfield when no argument is given", () => {
      const bitfield = new IRISBitField()
      expect(bitfield.raw).toEqual([])
      expect(bitfield.has(IRISFlags.ADMINISTRATOR)).toBe(false)
    })

    it("should initialize an empty bitfield when null is passed", () => {
      const bitfield = new IRISBitField(null)
      expect(bitfield.raw).toEqual([])
    })

    it("should initialize from raw integer array [1]", () => {
      const bitfield = IRISBitField.fromRaw([1])
      expect(bitfield.raw).toEqual([1])
      expect(bitfield.has(IRISFlags.ADMINISTRATOR)).toBe(true)
      expect(bitfield.has("ADMINISTRATOR")).toBe(true)
    })

    it("should initialize from BigInt", () => {
      const bitfield = IRISBitField.fromBigInt(IRISFlags.ADMINISTRATOR)
      expect(bitfield.raw).toEqual([1])
      expect(bitfield.has(IRISFlags.ADMINISTRATOR)).toBe(true)
    })

    it("should add and remove ADMINISTRATOR permission", () => {
      const bitfield = new IRISBitField()
      expect(bitfield.has(IRISFlags.ADMINISTRATOR)).toBe(false)

      bitfield.add(IRISFlags.ADMINISTRATOR)
      expect(bitfield.raw).toEqual([1])
      expect(bitfield.has(IRISFlags.ADMINISTRATOR)).toBe(true)

      bitfield.remove(IRISFlags.ADMINISTRATOR)
      expect(bitfield.raw).toEqual([])
      expect(bitfield.has(IRISFlags.ADMINISTRATOR)).toBe(false)
    })

    it("should support toArray() returning active flag keys", () => {
      const bitfield = new IRISBitField([1])
      expect(bitfield.toArray()).toEqual(["ADMINISTRATOR"])

      const empty = new IRISBitField()
      expect(empty.toArray()).toEqual([])
    })

    it("should support toBigInt()", () => {
      const bitfield = new IRISBitField([1])
      expect(bitfield.toBigInt()).toBe(1n)

      const empty = new IRISBitField()
      expect(empty.toBigInt()).toBe(0n)
    })

    it("should support clone() and equals()", () => {
      const bitfield1 = new IRISBitField([1])
      const bitfield2 = bitfield1.clone()

      expect(bitfield1.equals(bitfield2)).toBe(true)
      expect(bitfield1.equals([1])).toBe(true)
      expect(bitfield1.equals([])).toBe(false)
    })

    it("should support BitField alias", () => {
      const bitfield = new BitField([1])
      expect(bitfield.has(BitField.Flags.ADMINISTRATOR)).toBe(true)
    })

    it("should throw error when resolving invalid flag key string", () => {
      expect(() => IRISBitField.resolve("INVALID_FLAG" as never)).toThrow(/Invalid permission flag key/)
    })

    it("should throw error when resolving invalid non-positive bigint", () => {
      expect(() => IRISBitField.resolve(0n)).toThrow(/must be a positive bigint/)
    })
  })

  describe("hasPermission()", () => {
    it("should return false for null permissions", () => {
      expect(hasPermission(null, IRISFlags.ADMINISTRATOR)).toBe(false)
      expect(hasPermission(null, "ADMINISTRATOR")).toBe(false)
    })

    it("should return false for empty array", () => {
      expect(hasPermission([], IRISFlags.ADMINISTRATOR)).toBe(false)
    })

    it("should return true for [1] with ADMINISTRATOR", () => {
      expect(hasPermission([1], IRISFlags.ADMINISTRATOR)).toBe(true)
      expect(hasPermission([1], "ADMINISTRATOR")).toBe(true)
      expect(hasPermission([1], [IRISFlags.ADMINISTRATOR])).toBe(true)
      // ADMINISTRATOR automatically grants SDUI_ELYSIA_CALLS
      expect(hasPermission([1], IRISFlags.SDUI_ELYSIA_CALLS)).toBe(true)
    })

    it("should evaluate SDUI_ELYSIA_CALLS correctly without ADMINISTRATOR", () => {
      // 1n << 1n = 2 ([2])
      expect(hasPermission([2], IRISFlags.SDUI_ELYSIA_CALLS)).toBe(true)
      expect(hasPermission([2], "SDUI_ELYSIA_CALLS")).toBe(true)
      expect(hasPermission([2], IRISFlags.ADMINISTRATOR)).toBe(false)
    })

    it("should support checkType 'any'", () => {
      expect(hasPermission([1], [IRISFlags.ADMINISTRATOR], "any")).toBe(true)
      expect(hasPermission([], [IRISFlags.ADMINISTRATOR], "any")).toBe(false)
    })
  })

  describe("NestJS Permissions Decorator & Guard", () => {
    it("should create metadata using @RequirePermissions / @Permissions", () => {
      class TestController {}
      RequirePermissions(IRISFlags.ADMINISTRATOR)(TestController)

      const metadata = Reflect.getMetadata(
        PERMISSIONS_KEY,
        TestController
      ) as PermissionsMetadata

      expect(metadata).toBeTruthy()
      expect(metadata.flags).toEqual([IRISFlags.ADMINISTRATOR])
      expect(metadata.operator).toBe("all")
    })

    it("should activate route when user has required permissions", () => {
      const reflector = new Reflector()
      const guard = new PermissionsGuard(reflector)

      const mockContext = {
        getHandler: () => () => {},
        getClass: () => class {},
        switchToHttp: () => ({
          getRequest: (): RequestWithUser => ({
            user: { permissions: [1] },
          }),
        }),
      } as unknown as ExecutionContext

      reflector.getAllAndOverride = () => ({
        flags: [IRISFlags.ADMINISTRATOR],
        operator: "all",
      })

      expect(guard.canActivate(mockContext)).toBe(true)
    })

    it("should deny route when user does not have required permissions", () => {
      const reflector = new Reflector()
      const guard = new PermissionsGuard(reflector)

      const mockContext = {
        getHandler: () => () => {},
        getClass: () => class {},
        switchToHttp: () => ({
          getRequest: (): RequestWithUser => ({
            user: { permissions: [] },
          }),
        }),
      } as unknown as ExecutionContext

      reflector.getAllAndOverride = () => ({
        flags: [IRISFlags.ADMINISTRATOR],
        operator: "all",
      })

      expect(guard.canActivate(mockContext)).toBe(false)
    })

    it("should deny route when user is null / unauthenticated", () => {
      const reflector = new Reflector()
      const guard = new PermissionsGuard(reflector)

      const mockContext = {
        getHandler: () => () => {},
        getClass: () => class {},
        switchToHttp: () => ({
          getRequest: (): RequestWithUser => ({
            user: null,
          }),
        }),
      } as unknown as ExecutionContext

      reflector.getAllAndOverride = () => ({
        flags: [IRISFlags.ADMINISTRATOR],
        operator: "all",
      })

      expect(guard.canActivate(mockContext)).toBe(false)
    })

    it("should allow route when no permission metadata is set", () => {
      const reflector = new Reflector()
      const guard = new PermissionsGuard(reflector)

      const mockContext = {
        getHandler: () => () => {},
        getClass: () => class {},
        switchToHttp: () => ({
          getRequest: (): RequestWithUser => ({
            user: null,
          }),
        }),
      } as unknown as ExecutionContext

      reflector.getAllAndOverride = () => null

      expect(guard.canActivate(mockContext)).toBe(true)
    })
  })
})
