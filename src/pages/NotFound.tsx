import { ButtonLink, ErrorState } from '../components/ui'

export default function NotFound() {
  return (
    <ErrorState
      title="Page not found"
      body="That address does not match any screen in DOLOOP."
      action={<ButtonLink to="/" variant="primary">Back to overview</ButtonLink>}
    />
  )
}
