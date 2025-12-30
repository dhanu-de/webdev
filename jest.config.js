export default {
    preset: 'ts-jest',
    testEnvironment: 'node',
    moduleNameMapper: {
        '^\\$lib/(.*)$': '<rootDir>/src/lib/$1',
        '^\\$routes/(.*)$': '<rootDir>/src/routes/$1'
    },
    testMatch: ['**/tests/**/*.test.ts'],
    collectCoverageFrom: [
        'src/**/*.ts',
        '!src/**/*.d.ts',
        '!src/service-worker.ts'
    ],
    testPathIgnorePatterns: ['/node_modules/'],
    transform: {
        '^.+\\.ts$': 'ts-jest'
    }
};