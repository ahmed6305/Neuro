import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import ErrorBoundary from './ErrorBoundary';

describe('ErrorBoundary', () => {
    let originalConsoleError;

    beforeEach(() => {
        // Suppress console.error in tests since we expect errors to be thrown
        originalConsoleError = console.error;
        console.error = vi.fn();
    });

    afterEach(() => {
        console.error = originalConsoleError;
        vi.restoreAllMocks();
    });

    it('renders children when there is no error', () => {
        render(
            <ErrorBoundary>
                <div data-testid="child">Happy Path Child</div>
            </ErrorBoundary>
        );

        expect(screen.getByTestId('child')).toBeInTheDocument();
        expect(screen.getByText('Happy Path Child')).toBeInTheDocument();
    });

    it('renders fallback UI when a child throws an error', () => {
        const ThrowError = () => {
            throw new Error('Test error');
        };

        render(
            <ErrorBoundary>
                <ThrowError />
            </ErrorBoundary>
        );

        expect(screen.getByText('Something went wrong')).toBeInTheDocument();
        expect(screen.getByText('We apologize for the inconvenience. An unexpected error has occurred.')).toBeInTheDocument();
        expect(screen.getByText('Error: Test error')).toBeInTheDocument();
        expect(screen.getByText('Reload Application')).toBeInTheDocument();
    });

    it('calls console.error when a child throws an error', () => {
        const ThrowError = () => {
            throw new Error('Another test error');
        };

        render(
            <ErrorBoundary>
                <ThrowError />
            </ErrorBoundary>
        );

        expect(console.error).toHaveBeenCalled();

        // React might log errors to console.error before ErrorBoundary does.
        // Let's find the call that has 'Uncaught error:' as the first argument.
        const uncaughtErrorCall = console.error.mock.calls.find(call => call[0] === 'Uncaught error:');
        expect(uncaughtErrorCall).toBeDefined();
        expect(uncaughtErrorCall[1]).toBeInstanceOf(Error);
        expect(uncaughtErrorCall[1].message).toBe('Another test error');
    });

    it('reloads the application when the reload button is clicked', () => {
        // Mock window.location.reload
        const originalLocation = window.location;
        delete window.location;
        window.location = { reload: vi.fn() };

        const ThrowError = () => {
            throw new Error('Test error for reload');
        };

        render(
            <ErrorBoundary>
                <ThrowError />
            </ErrorBoundary>
        );

        const reloadButton = screen.getByText('Reload Application');
        fireEvent.click(reloadButton);

        expect(window.location.reload).toHaveBeenCalled();

        // Restore window.location
        window.location = originalLocation;
    });
});
