import { json } from '@sveltejs/kit';

export async function GET() {
	return json({
		status: 'ok',
		message: 'ImageForge API is running',
		version: '1.0.0',
		endpoints: {
			process: {
				method: 'POST',
				path: '/api/process',
				description: 'Apply image filters'
			},
			storage: {
				method: 'GET|POST|DELETE',
				path: '/api/storage',
				description: 'Manage stored images'
			},
			health: {
				method: 'GET',
				path: '/api/health',
				description: 'Check API status'
			}
		}
	});
}
