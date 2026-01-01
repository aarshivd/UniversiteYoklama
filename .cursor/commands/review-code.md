# Code Review Checklist

Perform a comprehensive code review focusing on:

## Functionality
- [ ] Code accomplishes its intended purpose
- [ ] Edge cases are handled properly
- [ ] Error handling is appropriate and user-friendly

## React 19 Best Practices
- [ ] Using useActionState instead of manual form state
- [ ] Refs accessed as props (no forwardRef)
- [ ] Proper Suspense boundaries for async components
- [ ] useOptimistic for optimistic UI updates

## TypeScript Quality
- [ ] Strict types with no 'any' usage
- [ ] Proper interface definitions for props
- [ ] Type guards for narrowing when needed

## Performance
- [ ] No unnecessary re-renders
- [ ] Proper memoization where needed
- [ ] Code splitting opportunities identified
- [ ] Images optimized and lazy loaded

## Accessibility
- [ ] Semantic HTML elements used
- [ ] ARIA labels on interactive elements
- [ ] Keyboard navigation support
- [ ] Color contrast meets WCAG AA (4.5:1)

## Output
Provide findings organized by severity (Critical, Warning, Suggestion).