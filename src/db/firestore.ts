import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

export interface Plan {
  id: string;
  userId: string;
  createdAt: string;
  input: any;
  meals: any[];
  groceryList: any;
  staplesToCheck: string[];
  totalCostInr: number;
  budgetInr: number;
  feasible: boolean;
  appliedBudgetSwaps: any[];
}

export interface IDataStore {
  savePlan(userId: string, plan: Plan): Promise<Plan>;
  getPlan(userId: string, planId: string): Promise<Plan | null>;
}

// 1. In-Memory implementation (Development & Offline local testing fallback)
class InMemoryDataStore implements IDataStore {
  private plans = new Map<string, Map<string, Plan>>();

  async savePlan(userId: string, plan: Plan): Promise<Plan> {
    if (!this.plans.has(userId)) {
      this.plans.set(userId, new Map());
    }
    this.plans.get(userId)!.set(plan.id, plan);
    return plan;
  }

  async getPlan(userId: string, planId: string): Promise<Plan | null> {
    const userPlans = this.plans.get(userId);
    if (!userPlans) return null;
    return userPlans.get(planId) || null;
  }
}

// 2. Firestore implementation (Production)
class FirestoreDataStore implements IDataStore {
  private db: Firestore;

  constructor() {
    if (getApps().length === 0) {
      initializeApp({
        projectId: process.env.GCP_PROJECT_ID || 'promptwars-499219'
      });
    }
    this.db = getFirestore();
    this.db.settings({ ignoreUndefinedProperties: true });
  }

  async savePlan(userId: string, plan: Plan): Promise<Plan> {
    const docRef = this.db.collection('users').doc(userId).collection('plans').doc(plan.id);
    await docRef.set(plan);
    return plan;
  }

  async getPlan(userId: string, planId: string): Promise<Plan | null> {
    const doc = await this.db.collection('users').doc(userId).collection('plans').doc(planId).get();
    if (!doc.exists) return null;
    return doc.data() as Plan;
  }
}

let datastore: IDataStore;

if (process.env.NODE_ENV === 'test') {
  console.log('Datastore: Using local IN-MEMORY database (Test mode)');
  datastore = new InMemoryDataStore();
} else {
  try {
    console.log('Datastore: Initializing Firestore native database...');
    datastore = new FirestoreDataStore();
  } catch (err) {
    console.warn('Datastore: Firestore failed to initialize, falling back to IN-MEMORY datastore.', err);
    datastore = new InMemoryDataStore();
  }
}

export { datastore };
