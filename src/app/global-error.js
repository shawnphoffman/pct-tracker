'use client'

import * as Sentry from '@sentry/nextjs'
import NextError from 'next/error'
import { useEffect } from 'react'

// Reports render errors anywhere in the App Router to Sentry, then shows the
// default Next.js error page (status 0 because the App Router does not expose
// status codes for render errors).
export default function GlobalError({ error }) {
	useEffect(() => {
		Sentry.captureException(error)
	}, [error])

	return (
		<html lang="en">
			<body>
				<NextError statusCode={0} />
			</body>
		</html>
	)
}
