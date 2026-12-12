import "@orpc/openapi/extensions/route";
import { z } from "zod";
export declare const requestContextSchema: z.ZodObject<{
    user: z.ZodNullable<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        email: z.ZodString;
        emailVerified: z.ZodBoolean;
        image: z.ZodNullable<z.ZodString>;
        role: z.ZodNullable<z.ZodString>;
        isAnonymous: z.ZodNullable<z.ZodBoolean>;
        locale: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    userId: z.ZodNullable<z.ZodString>;
    isAuthenticated: z.ZodBoolean;
    authMethod: z.ZodEnum<{
        anonymous: "anonymous";
        apiKey: "apiKey";
        none: "none";
        session: "session";
    }>;
    principal: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
        type: z.ZodLiteral<"user">;
        userId: z.ZodString;
        user: z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            email: z.ZodString;
            emailVerified: z.ZodBoolean;
            image: z.ZodNullable<z.ZodString>;
            role: z.ZodNullable<z.ZodString>;
            isAnonymous: z.ZodNullable<z.ZodBoolean>;
            locale: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"organization">;
        organizationId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"anonymous">;
        userId: z.ZodString;
        user: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            email: z.ZodString;
            emailVerified: z.ZodBoolean;
            image: z.ZodNullable<z.ZodString>;
            role: z.ZodNullable<z.ZodString>;
            isAnonymous: z.ZodNullable<z.ZodBoolean>;
            locale: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>]>>;
    apiKey: z.ZodNullable<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodNullable<z.ZodString>;
        permissions: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
    }, z.core.$strip>>;
    permissions: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
    session: z.ZodNullable<z.ZodObject<{
        id: z.ZodString;
        token: z.ZodString;
        userId: z.ZodString;
        expiresAt: z.ZodDate;
        activeOrganizationId: z.ZodNullable<z.ZodString>;
        activeTeamId: z.ZodNullable<z.ZodString>;
        user: z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            email: z.ZodString;
            emailVerified: z.ZodBoolean;
            image: z.ZodNullable<z.ZodString>;
            role: z.ZodNullable<z.ZodString>;
            isAnonymous: z.ZodNullable<z.ZodBoolean>;
            locale: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    near: z.ZodObject<{
        primaryAccountId: z.ZodNullable<z.ZodString>;
        linkedAccounts: z.ZodArray<z.ZodObject<{
            accountId: z.ZodString;
            network: z.ZodString;
            publicKey: z.ZodString;
            isPrimary: z.ZodBoolean;
        }, z.core.$strip>>;
        hasNearAccount: z.ZodBoolean;
    }, z.core.$strip>;
    nearAccountId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    organization: z.ZodObject<{
        activeOrganizationId: z.ZodNullable<z.ZodString>;
        organization: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            slug: z.ZodString;
            logo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            metadata: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            status: z.ZodDefault<z.ZodEnum<{
                active: "active";
                pending: "pending";
                rejected: "rejected";
            }>>;
        }, z.core.$strip>>;
        member: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            role: z.ZodString;
        }, z.core.$strip>>;
        isPersonal: z.ZodBoolean;
        hasOrganization: z.ZodBoolean;
        teams: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            areas: z.ZodArray<z.ZodString>;
            permissions: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
        activeTeamId: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    organizations: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        role: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
        slug: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const contract: {
    getSession: import("@orpc/contract").ProcedureContractBuilderWithOutput<z.ZodObject<{
        session: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            token: z.ZodString;
            userId: z.ZodString;
            expiresAt: z.ZodDate;
            activeOrganizationId: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        user: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            email: z.ZodString;
            emailVerified: z.ZodBoolean;
            image: z.ZodNullable<z.ZodString>;
            role: z.ZodNullable<z.ZodString>;
            isAnonymous: z.ZodNullable<z.ZodBoolean>;
            locale: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>, {
        readonly UNAUTHORIZED: {
            readonly status: 401;
            readonly data: z.ZodObject<{
                apiKeyProvided: z.ZodBoolean;
                provider: z.ZodOptional<z.ZodString>;
                authType: z.ZodOptional<z.ZodEnum<{
                    apiKey: "apiKey";
                    oauth: "oauth";
                    token: "token";
                }>>;
            }, z.core.$strip>;
        };
        readonly FORBIDDEN: {
            readonly status: 403;
            readonly data: z.ZodObject<{
                requiredPermissions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                action: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly NOT_FOUND: {
            readonly status: 404;
            readonly data: z.ZodObject<{
                resource: z.ZodOptional<z.ZodString>;
                resourceId: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly BAD_REQUEST: {
            readonly status: 400;
            readonly data: z.ZodObject<{
                invalidFields: z.ZodOptional<z.ZodArray<z.ZodString>>;
                validationErrors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    field: z.ZodString;
                    message: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>;
        };
    }>;
    getContext: import("@orpc/contract").ProcedureContractBuilderWithOutput<z.ZodObject<{
        user: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            email: z.ZodString;
            emailVerified: z.ZodBoolean;
            image: z.ZodNullable<z.ZodString>;
            role: z.ZodNullable<z.ZodString>;
            isAnonymous: z.ZodNullable<z.ZodBoolean>;
            locale: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        userId: z.ZodNullable<z.ZodString>;
        isAuthenticated: z.ZodBoolean;
        authMethod: z.ZodEnum<{
            anonymous: "anonymous";
            apiKey: "apiKey";
            none: "none";
            session: "session";
        }>;
        principal: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
            type: z.ZodLiteral<"user">;
            userId: z.ZodString;
            user: z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                email: z.ZodString;
                emailVerified: z.ZodBoolean;
                image: z.ZodNullable<z.ZodString>;
                role: z.ZodNullable<z.ZodString>;
                isAnonymous: z.ZodNullable<z.ZodBoolean>;
                locale: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
        }, z.core.$strip>, z.ZodObject<{
            type: z.ZodLiteral<"organization">;
            organizationId: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            type: z.ZodLiteral<"anonymous">;
            userId: z.ZodString;
            user: z.ZodNullable<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                email: z.ZodString;
                emailVerified: z.ZodBoolean;
                image: z.ZodNullable<z.ZodString>;
                role: z.ZodNullable<z.ZodString>;
                isAnonymous: z.ZodNullable<z.ZodBoolean>;
                locale: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>]>>;
        apiKey: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodNullable<z.ZodString>;
            permissions: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
        }, z.core.$strip>>;
        permissions: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
        session: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            token: z.ZodString;
            userId: z.ZodString;
            expiresAt: z.ZodDate;
            activeOrganizationId: z.ZodNullable<z.ZodString>;
            activeTeamId: z.ZodNullable<z.ZodString>;
            user: z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                email: z.ZodString;
                emailVerified: z.ZodBoolean;
                image: z.ZodNullable<z.ZodString>;
                role: z.ZodNullable<z.ZodString>;
                isAnonymous: z.ZodNullable<z.ZodBoolean>;
                locale: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
        }, z.core.$strip>>;
        near: z.ZodObject<{
            primaryAccountId: z.ZodNullable<z.ZodString>;
            linkedAccounts: z.ZodArray<z.ZodObject<{
                accountId: z.ZodString;
                network: z.ZodString;
                publicKey: z.ZodString;
                isPrimary: z.ZodBoolean;
            }, z.core.$strip>>;
            hasNearAccount: z.ZodBoolean;
        }, z.core.$strip>;
        nearAccountId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        organization: z.ZodObject<{
            activeOrganizationId: z.ZodNullable<z.ZodString>;
            organization: z.ZodNullable<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                slug: z.ZodString;
                logo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                metadata: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
                status: z.ZodDefault<z.ZodEnum<{
                    active: "active";
                    pending: "pending";
                    rejected: "rejected";
                }>>;
            }, z.core.$strip>>;
            member: z.ZodNullable<z.ZodObject<{
                id: z.ZodString;
                role: z.ZodString;
            }, z.core.$strip>>;
            isPersonal: z.ZodBoolean;
            hasOrganization: z.ZodBoolean;
            teams: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                areas: z.ZodArray<z.ZodString>;
                permissions: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
            }, z.core.$strip>>;
            activeTeamId: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        organizations: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            role: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            slug: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>>;
    }, z.core.$strip>, {
        readonly UNAUTHORIZED: {
            readonly status: 401;
            readonly data: z.ZodObject<{
                apiKeyProvided: z.ZodBoolean;
                provider: z.ZodOptional<z.ZodString>;
                authType: z.ZodOptional<z.ZodEnum<{
                    apiKey: "apiKey";
                    oauth: "oauth";
                    token: "token";
                }>>;
            }, z.core.$strip>;
        };
        readonly FORBIDDEN: {
            readonly status: 403;
            readonly data: z.ZodObject<{
                requiredPermissions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                action: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly NOT_FOUND: {
            readonly status: 404;
            readonly data: z.ZodObject<{
                resource: z.ZodOptional<z.ZodString>;
                resourceId: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly BAD_REQUEST: {
            readonly status: 400;
            readonly data: z.ZodObject<{
                invalidFields: z.ZodOptional<z.ZodArray<z.ZodString>>;
                validationErrors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    field: z.ZodString;
                    message: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>;
        };
    }>;
    listOrganizations: import("@orpc/contract").ProcedureContractBuilderWithOutput<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        slug: z.ZodString;
        logo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        metadata: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
        status: z.ZodDefault<z.ZodEnum<{
            active: "active";
            pending: "pending";
            rejected: "rejected";
        }>>;
        createdAt: z.ZodDate;
    }, z.core.$strip>>, {
        readonly UNAUTHORIZED: {
            readonly status: 401;
            readonly data: z.ZodObject<{
                apiKeyProvided: z.ZodBoolean;
                provider: z.ZodOptional<z.ZodString>;
                authType: z.ZodOptional<z.ZodEnum<{
                    apiKey: "apiKey";
                    oauth: "oauth";
                    token: "token";
                }>>;
            }, z.core.$strip>;
        };
        readonly FORBIDDEN: {
            readonly status: 403;
            readonly data: z.ZodObject<{
                requiredPermissions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                action: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly NOT_FOUND: {
            readonly status: 404;
            readonly data: z.ZodObject<{
                resource: z.ZodOptional<z.ZodString>;
                resourceId: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly BAD_REQUEST: {
            readonly status: 400;
            readonly data: z.ZodObject<{
                invalidFields: z.ZodOptional<z.ZodArray<z.ZodString>>;
                validationErrors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    field: z.ZodString;
                    message: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>;
        };
    }>;
    deleteOrganization: import("@orpc/contract").ProcedureContractBuilderWithInputOutput<z.ZodObject<{
        organizationId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        success: z.ZodBoolean;
    }, z.core.$strip>, {
        readonly UNAUTHORIZED: {
            readonly status: 401;
            readonly data: z.ZodObject<{
                apiKeyProvided: z.ZodBoolean;
                provider: z.ZodOptional<z.ZodString>;
                authType: z.ZodOptional<z.ZodEnum<{
                    apiKey: "apiKey";
                    oauth: "oauth";
                    token: "token";
                }>>;
            }, z.core.$strip>;
        };
        readonly FORBIDDEN: {
            readonly status: 403;
            readonly data: z.ZodObject<{
                requiredPermissions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                action: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly NOT_FOUND: {
            readonly status: 404;
            readonly data: z.ZodObject<{
                resource: z.ZodOptional<z.ZodString>;
                resourceId: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly BAD_REQUEST: {
            readonly status: 400;
            readonly data: z.ZodObject<{
                invalidFields: z.ZodOptional<z.ZodArray<z.ZodString>>;
                validationErrors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    field: z.ZodString;
                    message: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>;
        };
    }>;
    listMembers: import("@orpc/contract").ProcedureContractBuilderWithInputOutput<z.ZodObject<{
        organizationId: z.ZodOptional<z.ZodString>;
        limit: z.ZodOptional<z.ZodNumber>;
        offset: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>, z.ZodObject<{
        members: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            userId: z.ZodString;
            organizationId: z.ZodString;
            role: z.ZodString;
            createdAt: z.ZodDate;
            user: z.ZodNullable<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodNullable<z.ZodString>;
                email: z.ZodNullable<z.ZodString>;
                image: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        total: z.ZodNumber;
    }, z.core.$strip>, {
        readonly UNAUTHORIZED: {
            readonly status: 401;
            readonly data: z.ZodObject<{
                apiKeyProvided: z.ZodBoolean;
                provider: z.ZodOptional<z.ZodString>;
                authType: z.ZodOptional<z.ZodEnum<{
                    apiKey: "apiKey";
                    oauth: "oauth";
                    token: "token";
                }>>;
            }, z.core.$strip>;
        };
        readonly FORBIDDEN: {
            readonly status: 403;
            readonly data: z.ZodObject<{
                requiredPermissions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                action: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly NOT_FOUND: {
            readonly status: 404;
            readonly data: z.ZodObject<{
                resource: z.ZodOptional<z.ZodString>;
                resourceId: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly BAD_REQUEST: {
            readonly status: 400;
            readonly data: z.ZodObject<{
                invalidFields: z.ZodOptional<z.ZodArray<z.ZodString>>;
                validationErrors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    field: z.ZodString;
                    message: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>;
        };
    }>;
    listUserInvitations: import("@orpc/contract").ProcedureContractBuilderWithOutput<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        organizationId: z.ZodString;
        email: z.ZodNullable<z.ZodString>;
        role: z.ZodNullable<z.ZodString>;
        status: z.ZodString;
        expiresAt: z.ZodDate;
        inviterId: z.ZodString;
        teamId: z.ZodNullable<z.ZodString>;
        nearAccountId: z.ZodNullable<z.ZodString>;
        nearNetwork: z.ZodNullable<z.ZodEnum<{
            mainnet: "mainnet";
            testnet: "testnet";
        }>>;
        organizationName: z.ZodOptional<z.ZodString>;
        organizationSlug: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>, {
        readonly UNAUTHORIZED: {
            readonly status: 401;
            readonly data: z.ZodObject<{
                apiKeyProvided: z.ZodBoolean;
                provider: z.ZodOptional<z.ZodString>;
                authType: z.ZodOptional<z.ZodEnum<{
                    apiKey: "apiKey";
                    oauth: "oauth";
                    token: "token";
                }>>;
            }, z.core.$strip>;
        };
        readonly FORBIDDEN: {
            readonly status: 403;
            readonly data: z.ZodObject<{
                requiredPermissions: z.ZodOptional<z.ZodArray<z.ZodString>>;
                action: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly NOT_FOUND: {
            readonly status: 404;
            readonly data: z.ZodObject<{
                resource: z.ZodOptional<z.ZodString>;
                resourceId: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
        readonly BAD_REQUEST: {
            readonly status: 400;
            readonly data: z.ZodObject<{
                invalidFields: z.ZodOptional<z.ZodArray<z.ZodString>>;
                validationErrors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    field: z.ZodString;
                    message: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>;
        };
    }>;
};
export type ContractType = typeof contract;
