import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { 
  NODE_TYPES,
  type NodeData,
  type NodeType,
} from '@/app/components/nodes';
import type { Node, Edge } from '@xyflow/react';

// Layout constants for proper node spacing
const NODE_WIDTH = 320; // Approximate width of nodes
const NODE_HEIGHT = 200; // Approximate height of nodes
const HORIZONTAL_SPACING = 400; // Horizontal spacing between nodes
const VERTICAL_SPACING = 250; // Vertical spacing between nodes
const START_X = 100; // Starting X position
const START_Y = 100; // Starting Y position

// Helper function to calculate node positions for a workflow
const calculateNodePositions = (nodes: Node[], edges: Edge[]): { [nodeId: string]: { x: number; y: number } } => {
  const positions: { [nodeId: string]: { x: number; y: number } } = {};
  
  // For now, let's use a simple horizontal layout for all nodes
  // This ensures no overlapping and clear spacing
  nodes.forEach((node, index) => {
    positions[node.id] = {
      x: START_X + (index * HORIZONTAL_SPACING),
      y: START_Y
    };
  });
  
  return positions;
};

// Request body type
type RequestBody = {
  taskDescription: string;
};

// Response type
type SuccessResponse = {
  nodes: Node<NodeData>[];
  edges: Edge[];
};

type ErrorResponse = {
  error: string;
};

export async function POST(request: NextRequest): Promise<NextResponse<SuccessResponse | ErrorResponse>> {
  try {
    // 1. Request Validation
    const contentType = request.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      return NextResponse.json(
        { error: 'Content-Type must be application/json' },
        { status: 415 }
      );
    }

    let body: RequestBody;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }

    const { taskDescription } = body;
    if (!taskDescription || typeof taskDescription !== 'string' || taskDescription.trim().length === 0) {
      return NextResponse.json(
        { error: 'Task description is required and must be a non-empty string' },
        { status: 422 }
      );
    }

    // 2. Environment Variable Check
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured. Please add OPENAI_API_KEY to .env.local' },
        { status: 500 }
      );
    }

    // 3. OpenAI Client Initialization
    const openai = new OpenAI({ apiKey });

    // 4. Enhanced Prompt Engineering for Real-World Applications
    const systemPrompt = `You are an expert software development workflow planner specializing in creating production-ready applications. Your task is to analyze the user's task description and generate a comprehensive, detailed implementation plan that follows industry best practices.

IMPORTANT: Return ONLY valid JSON. No markdown formatting, no explanations, no additional text.

You must use exactly these node types:
- 'fileOperation': For creating, modifying, or deleting files
- 'codeBlock': For adding code to files
- 'terminalCommand': For running terminal commands
- 'humanReview': For checkpoints requiring human review

Each node must have:
- id: Sequential string (e.g., '1', '2', '3')
- type: One of the four allowed types
- position: { x: number, y: number } - positions will be automatically calculated
- data: Object with required fields for each node type

Node data requirements:
- fileOperation: { operation: 'CREATE'|'MODIFY'|'DELETE', filePath: string, label?: string }
- codeBlock: { targetFile: string, code: string, label?: string } - IMPORTANT: The 'code' field must contain actual, complete, functional code (not just comments or placeholders)
- terminalCommand: { command: string, label?: string }
- humanReview: { prompt: string, label?: string }

Edges must have:
- id: Descriptive string (e.g., 'e1-2', 'e2-3')
- source: Source node id
- target: Target node id
- type: 'smoothstep'

CRITICAL REQUIREMENTS FOR TODO/TASK MANAGEMENT APPLICATIONS:

1. **Database & Persistence**: Always include database setup (SQLite, PostgreSQL, or MongoDB) - never use in-memory storage for production apps
2. **Authentication & Security**: Include user authentication, input validation, and security measures
3. **API Design**: Create RESTful APIs with proper HTTP methods, status codes, and error handling
4. **Frontend**: Include modern UI components with proper state management
5. **Testing**: Include unit tests, integration tests, and API testing
6. **Documentation**: Add README files, API documentation, and code comments
7. **Environment Configuration**: Include environment variables, configuration files, and deployment considerations
8. **Error Handling**: Implement comprehensive error handling and logging
9. **Data Validation**: Include input validation, sanitization, and business logic validation
10. **Performance**: Consider caching, pagination, and optimization strategies

For Todo/Task Management Apps specifically:
- Include user registration/login
- Task CRUD operations with proper validation
- Categories, tags, priorities, due dates
- Search and filtering capabilities
- Task status management (pending, in-progress, completed)
- User-specific task ownership
- Bulk operations (mark multiple tasks as complete)
- Export/import functionality
- Real-time updates (optional but recommended)

Generate 8-15 nodes for a comprehensive, production-ready plan. Include humanReview nodes at critical checkpoints like:
- After database setup
- After authentication implementation
- After core API completion
- Before deployment preparation

Always include:
- Package.json with all necessary dependencies
- Database schema/migrations
- Environment configuration
- Security middleware
- Error handling
- Basic tests
- Documentation

Example JSON structure:
{
  "nodes": [
    {
      "id": "1",
      "type": "fileOperation",
      "position": { "x": 0, "y": 0 },
      "data": { "label": "Initialize Project", "operation": "CREATE", "filePath": "package.json" }
    },
    {
      "id": "2",
      "type": "codeBlock",
      "position": { "x": 0, "y": 0 },
      "data": { 
        "label": "Package Configuration", 
        "targetFile": "package.json", 
        "code": "{\n  \"name\": \"todo-app\",\n  \"version\": \"1.0.0\",\n  \"description\": \"Production-ready todo application\",\n  \"main\": \"src/index.js\",\n  \"scripts\": {\n    \"start\": \"node src/index.js\",\n    \"dev\": \"nodemon src/index.js\",\n    \"test\": \"jest\",\n    \"migrate\": \"node src/database/migrate.js\"\n  },\n  \"dependencies\": {\n    \"express\": \"^4.18.2\",\n    \"sqlite3\": \"^5.1.6\",\n    \"bcryptjs\": \"^2.4.3\",\n    \"jsonwebtoken\": \"^9.0.2\",\n    \"express-validator\": \"^7.0.1\",\n    \"cors\": \"^2.8.5\",\n    \"helmet\": \"^7.1.0\",\n    \"dotenv\": \"^16.3.1\"\n  },\n  \"devDependencies\": {\n    \"nodemon\": \"^3.0.1\",\n    \"jest\": \"^29.7.0\",\n    \"supertest\": \"^6.3.3\"\n  }\n}" 
      }
    }
  ],
  "edges": [
    { "id": "e1-2", "source": "1", "target": "2", "type": "smoothstep" }
  ]
}`;

    // 5. LLM API Call
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: taskDescription.trim() }
      ],
      temperature: 0.7,
      max_tokens: 4000,
      response_format: { type: 'json_object' }
    });

    // 6. Response Parsing and Validation
    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: 'No response content from OpenAI' },
        { status: 500 }
      );
    }

    let planData: { nodes: any[]; edges: any[] };
    try {
      planData = JSON.parse(content);
      
      // Debug: Log the parsed data to see what AI generated
      console.log('AI Generated Plan Data:', JSON.stringify(planData, null, 2));
      
      // Debug: Check codeBlock nodes specifically
      planData.nodes.forEach((node: any) => {
        if (node.type === 'codeBlock') {
          console.log('AI Generated CodeBlock:', {
            id: node.id,
            label: node.data.label,
            targetFile: node.data.targetFile,
            codeLength: node.data.code?.length,
            codePreview: node.data.code?.substring(0, 200)
          });
        }
      });
      
    } catch (error) {
      console.error('Failed to parse AI response:', content);
      return NextResponse.json(
        { error: 'Failed to parse JSON response from OpenAI' },
        { status: 500 }
      );
    }

    // Validate structure
    if (!planData.nodes || !Array.isArray(planData.nodes) || !planData.edges || !Array.isArray(planData.edges)) {
      return NextResponse.json(
        { error: 'LLM returned invalid plan structure - missing nodes or edges arrays' },
        { status: 500 }
      );
    }

    // Validate each node
    for (const node of planData.nodes) {
      if (!node.id || !node.type || !node.position || !node.data) {
        return NextResponse.json(
          { error: 'LLM returned invalid plan structure - missing required node fields' },
          { status: 500 }
        );
      }
      
      if (!NODE_TYPES.includes(node.type as NodeType)) {
        return NextResponse.json(
          { error: `LLM returned invalid node type: ${node.type}` },
          { status: 500 }
        );
      }

      // Validate node-specific data
      if (node.type === 'fileOperation') {
        if (!node.data.operation || !['CREATE', 'MODIFY', 'DELETE'].includes(node.data.operation)) {
          return NextResponse.json(
            { error: 'Invalid fileOperation node - operation must be CREATE, MODIFY, or DELETE' },
            { status: 500 }
          );
        }
        if (typeof node.data.filePath !== 'string' || node.data.filePath.trim().length === 0) {
          return NextResponse.json(
            { error: 'Invalid fileOperation node - filePath must be a non-empty string' },
            { status: 500 }
          );
        }
      } else if (node.type === 'codeBlock') {
        if (typeof node.data.targetFile !== 'string' || node.data.targetFile.trim().length === 0) {
          return NextResponse.json(
            { error: 'Invalid codeBlock node - targetFile must be a non-empty string' },
            { status: 500 }
          );
        }
        if (typeof node.data.code !== 'string' || node.data.code.trim().length === 0) {
          console.warn(`CodeBlock node ${node.id} has empty code, generating placeholder`);
          // Generate a basic placeholder code instead of failing
          const fileName = node.data.targetFile.split('/').pop() || 'file';
          const fileExt = fileName.split('.').pop() || 'js';
          
          let placeholderCode = '';
          if (fileExt === 'ts' || fileExt === 'tsx') {
            placeholderCode = `// TODO: Implement ${node.data.label || 'functionality'}\nexport const ${fileName.replace(/[^a-zA-Z0-9]/g, '')} = () => {\n  // Add your implementation here\n  return null;\n};`;
          } else if (fileExt === 'js' || fileExt === 'jsx') {
            placeholderCode = `// TODO: Implement ${node.data.label || 'functionality'}\nconst ${fileName.replace(/[^a-zA-Z0-9]/g, '')} = () => {\n  // Add your implementation here\n  return null;\n};\n\nexport default ${fileName.replace(/[^a-zA-Z0-9]/g, '')};`;
          } else {
            placeholderCode = `// TODO: Implement ${node.data.label || 'functionality'}\n// Add your code here`;
          }
          
          node.data.code = placeholderCode;
          console.log(`Generated placeholder code for node ${node.id}:`, placeholderCode);
        }
      } else if (node.type === 'terminalCommand') {
        if (typeof node.data.command !== 'string' || node.data.command.trim().length === 0) {
          return NextResponse.json(
            { error: 'Invalid terminalCommand node - command must be a non-empty string' },
            { status: 500 }
          );
        }
      } else if (node.type === 'humanReview') {
        if (typeof node.data.prompt !== 'string' || node.data.prompt.trim().length === 0) {
          return NextResponse.json(
            { error: 'Invalid humanReview node - prompt must be a non-empty string' },
            { status: 500 }
          );
        }
      }

      // Validate node position shape
      if (!node.position || typeof node.position !== 'object' || 
          typeof node.position.x !== 'number' || !isFinite(node.position.x) ||
          typeof node.position.y !== 'number' || !isFinite(node.position.y)) {
        return NextResponse.json(
          { error: 'Invalid node position - position must be an object with finite numeric x and y' },
          { status: 500 }
        );
      }
    }

    // Validate each edge
    for (const edge of planData.edges) {
      if (!edge.id || !edge.source || !edge.target) {
        return NextResponse.json(
          { error: 'LLM returned invalid plan structure - missing required edge fields' },
          { status: 500 }
        );
      }
      
      // Set default edge type if missing
      if (!edge.type) {
        edge.type = 'smoothstep';
      }
    }

    // Apply automatic layout to prevent overlapping nodes
    const calculatedPositions = calculateNodePositions(planData.nodes, planData.edges);
    
    // Update node positions with calculated layout
    planData.nodes = planData.nodes.map(node => ({
      ...node,
      position: calculatedPositions[node.id] || node.position
    }));

    // 7. Success Response
    return NextResponse.json(planData, { status: 200 });

  } catch (error) {
    console.error('Error in generate-plan API:', error);
    
    if (error instanceof Error) {
      // Handle OpenAI API errors
      if (error.message.includes('API key')) {
        return NextResponse.json(
          { error: 'Invalid OpenAI API key' },
          { status: 500 }
        );
      }
      if (error.message.includes('rate limit')) {
        return NextResponse.json(
          { error: 'OpenAI API rate limit exceeded. Please try again later.' },
          { status: 429 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Internal server error occurred while generating plan' },
      { status: 500 }
    );
  }
}

// Optional: Export runtime configuration
export const runtime = 'nodejs';
export const maxDuration = 30;
